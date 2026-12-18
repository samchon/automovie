import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreMotionWarp,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartWarpEffector,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionWarp,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { prepareAssembleSelectedHumanPosture } from "../../body-kinematics/prepareAssembleSelectedHumanPosture";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareOffset } from "../../hand-placement/human-hand/prepareOffset";
import { noHumanMotionValue } from "../../human-refusal-diagnostics/noHumanMotionValue";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { TOLERANCE } from "../../limb-chain-placement/refine-human-limb-socket-contact/TOLERANCE";
import { prepareLayPreparedLimb } from "../../prepared-track-sampling/prepareLayPreparedLimb";
import type { HumanFittedKeyProbe } from "../../prepared-tracks/HumanFittedKeyProbe";
import type { IHumanLimbKey } from "../../prepared-tracks/IHumanLimbKey";
import { placeHumanFittedKeys } from "../../prepared-tracks/placeHumanFittedKeys";
import { prepareHumanLimbTrackResult } from "../../prepared-tracks/prepareHumanLimbTrackResult";
import type { IHumanLimbBeneath } from "../../reach-placement/IHumanLimbBeneath";
import { prepareHumanLimbBeneath } from "../../reach-placement/prepareHumanLimbBeneath";
import type { IHumanFrameReader } from "../../reference-frames/IHumanFrameReader";
import { prepareHumanBeneathProjection } from "../../reference-frames/prepareHumanBeneathProjection";
import { prepareHumanFrame } from "../../reference-frames/prepareHumanFrame";
import type { IWarpSample } from "./IWarpSample";
import type { IWarpWindow } from "./IWarpWindow";
import { admitWarpWindow } from "./admitWarpWindow";
import { prepareWarpLimbKey } from "./prepareWarpLimbKey";
import { prepareWarpMovement } from "./prepareWarpMovement";
import { prepareWarpSkew } from "./prepareWarpSkew";
import { prepareWarpTurn } from "./prepareWarpTurn";

/**
 * Move the path a hand or foot takes beneath so it meets a target.
 *
 * The displacement at the landing grows over the window, after Witkin and
 * Popović, "Motion Warping" (SIGGRAPH 1995), and stays until the clock ends.
 * The target is read live until the landing and held from there on. The
 * authored rotation of the hand or foot stays. Keys are added wherever the
 * fitted limb leaves the warped path by more than the film tolerance.
 *
 * @param context The performer and the parts prepared beneath the warp.
 * @param phases The clock that names the window's instants.
 * @param props The effector, the target, the window, the mode and the mask.
 * @param path The operand's address, for the findings.
 * @returns The limb's track. A path the limb cannot follow to its end returns a
 *   `reach` finding, with the span before it when that span holds by itself.
 */
export function prepareWarpEffector<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  phases: IAutoMovieMotionHumanPhases<Instant>,
  props: IAutoMovieMotionHumanPartWarpEffector<Instant>["props"],
  path: string,
): IAutoMovieResult<
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPreparedPart | null
> {
  const window: ReturnType<typeof admitWarpWindow> = admitWarpWindow(
    context,
    phases,
    props,
    path,
  );
  if (!window.success) return window;
  const { start, land, mask }: IWarpWindow = window.value;
  const end: number = phases.end;
  const { effector }: typeof props = props;
  if (effector.type !== "hand" && effector.type !== "foot")
    return refuseHumanMotion({
      kind: "parameter",
      performer: context.subject,
      axis: `${path}.props.effector`,
      value: effector,
      reason: `a ${effector.type} has no limb goal a warp can move`,
      fix: "warp a hand or a foot, or warp the root with a point",
    }, context.offset + start);
  const { body }: IAutoMovieMotionHumanActionContext = context;
  const side: AutoMovieHumanSide = effector.side;
  const arm: boolean = effector.type === "hand";
  const limb: AutoMovieHumanLimb = `${side}${arm ? "Arm" : "Leg"}`;
  // The warped point from the wrist or ankle, in the hand's or foot's frame.
  const lever: IAutoMovieVector3 = effector.type === "foot"
    ? body.surfaces.sockets[
        `${effector.point ?? "sole"}${side === "left" ? "Left" : "Right"}`
      ].point
    : prepareOffset(body, side, effector.surface ?? "palm")().point;
  const { chain, parent } = body.chains[limb]!;
  const tip: number = AutoMovieCoreBoneIndex[chain.effector];
  const assemble: ReturnType<typeof prepareAssembleSelectedHumanPosture> =
    prepareAssembleSelectedHumanPosture(body, body.skeleton.bones);
  const posed: ReturnType<typeof preparePoseBones> = preparePoseBones(body, [
    chain.effector,
    chain.lower,
    parent!,
  ]);
  function pointOf(bone: IAutoMovieResolvedBone): IAutoMovieVector3 {
    return AutoMovieCoreVector3.add(
      bone.worldPosition,
      AutoMovieCoreQuaternion.rotateVector(bone.worldRotation, lever),
    );
  }

  const warnings: IAutoMovieMotionError[] = [];
  const held: IHumanLimbBeneath | undefined = prepareHumanLimbBeneath(
    context,
    limb,
  )(land);
  const input: IAutoMovieMotionHumanPreparedInput | undefined = held?.input;
  const beneath: ReturnType<typeof prepareHumanBeneathProjection<IWarpSample>> =
    prepareHumanBeneathProjection(context, (
      inputs: readonly IAutoMovieMotionHumanPreparedInput[],
    ): (
      posture: IAutoMovieMotionHumanPosture,
      frames: readonly IAutoMovieMotionFrameSample[],
    ) => IWarpSample => {
      const index: number = input === undefined ? -1 : inputs.indexOf(input);
      return (
        posture: IAutoMovieMotionHumanPosture,
        frames: readonly IAutoMovieMotionFrameSample[],
      ): IWarpSample => {
        const pose: IAutoMoviePose = assemble(posture).pose;
        const bones: IAutoMovieResolvedBones = posed(pose);
        return {
          posture,
          pose,
          bones,
          point: pointOf(bones[tip]!),
          frame: frames[index],
        };
      };
    }, end);
  function observe(t: number): ReturnType<typeof beneath> {
    const observed: ReturnType<typeof beneath> = beneath(t);
    if (observed.success) warnings.push(...(observed.warnings ?? []));
    return observed.success ? { success: true, value: observed.value } : observed;
  }
  const landed: ReturnType<typeof beneath> = observe(land);
  if (!landed.success) return landed;
  const opened: ReturnType<typeof beneath> = observe(start);
  if (!opened.success) return withContactWarnings(opened, { warnings });
  const landing: IWarpSample = landed.value;
  const opening: IWarpSample = opened.value;
  function sample(t: number): ReturnType<typeof beneath> {
    return t === start ? opened : t === land ? landed : observe(t);
  }

  const mode: IAutoMovieMotionWarp.Mode = props.mode ?? "displace";
  const travelled: ReturnType<typeof prepareWarpSkew> | undefined =
    mode === "skew"
      ? prepareWarpSkew((
          t: number,
        ): IAutoMovieResult<IAutoMovieVector3, IAutoMovieMotionError, null> => {
          const read: ReturnType<typeof beneath> = sample(t);
          return read.success
            ? { success: true, value: read.value.point }
            : read;
        }, start, land, context.offset)
      : undefined;
  if (travelled?.success === false)
    return withContactWarnings(travelled, { warnings });
  warnings.push(...(travelled?.warnings ?? []));
  const target: IHumanFrameReader["at"] = prepareHumanFrame(
    context,
    props.target,
  )().at;
  const goal: ReturnType<typeof target> = target(land);
  if (!goal.success) return withContactWarnings(goal, { warnings });
  warnings.push(...(goal.warnings ?? []));

  const displacement: ReturnType<
    typeof AutoMovieCoreMotionWarp.prepareDisplacement
  > = AutoMovieCoreMotionWarp.prepareDisplacement({
    translation: mask?.translation,
    rotation: 0,
  });
  const turn: ReturnType<typeof prepareWarpTurn> = prepareWarpTurn(
    context,
    props.frame ?? "world",
    side,
    landing.posture,
  );
  const movement: ReturnType<typeof prepareWarpMovement> = prepareWarpMovement({
    mode,
    opening: opening.point,
    landing: landing.point,
    start,
    land,
    skew: travelled?.value,
  });
  function shift(
    t: number,
    { point, posture }: IWarpSample,
  ): IAutoMovieResult<IAutoMovieVector3, IAutoMovieMotionError, null> {
    const read: ReturnType<typeof target> = t >= land ? goal : target(t);
    if (!read.success) return read;
    if (t < land) warnings.push(...(read.warnings ?? []));
    const aim: IAutoMovieRigidTransform = read.value;
    const whole: IAutoMovieVector3 = displacement(
      { position: landing.point, rotation: aim.rotation },
      aim,
    ).translation;
    return {
      success: true,
      value: movement(
        point,
        // Scaled axes are the world's, so only an added displacement turns.
        mode === "scale"
          ? whole
          : AutoMovieCoreQuaternion.rotateVector(turn(posture), whole),
        t,
      ),
    };
  }

  const fit: ReturnType<typeof prepareWarpLimbKey> = prepareWarpLimbKey(
    context,
    { name: limb, side, arm },
    lever,
    path,
  );
  const rests: boolean = (context.beneath ?? []).length === 0;
  function fitKey(
    t: number,
    under: IWarpSample,
    moved: IAutoMovieVector3,
  ): ReturnType<typeof fit> {
    return fit(
      t,
      under,
      moved,
      // Half the film tolerance is left to the curve between the keys.
      t === land ? TOLERANCE : AutoMovieCoreFilmTolerance.REFINEMENT / 2,
      t === end || (rests && t === start) ? "stop" : "pass",
    );
  }

  let certified: IAutoMovieMotionHumanPreparedLimb | undefined;
  const placed: ReturnType<typeof placeHumanFittedKeys<IHumanLimbKey>> =
    placeHumanFittedKeys<IHumanLimbKey>({
      type: "checked",
      times: [
        ...new Set([start, land, end, ...(held?.track?.position.times ?? [])]),
      ]
        .filter((t: number): boolean => start <= t && t <= end)
        .sort((a: number, b: number): number => a - b),
      fitResult(t: number): ReturnType<typeof fit> {
        const under: ReturnType<typeof beneath> = sample(t);
        if (!under.success) return under;
        const moved: ReturnType<typeof shift> = shift(t, under.value);
        return moved.success ? fitKey(t, under.value, moved.value) : moved;
      },
      error(
        keys: readonly IHumanLimbKey[],
        times: readonly number[],
      ): IAutoMovieResult<
        HumanFittedKeyProbe<IHumanLimbKey>,
        IAutoMovieMotionError,
        null
      > {
        const track: ReturnType<typeof prepareHumanLimbTrackResult> =
          prepareHumanLimbTrackResult({
            start,
            end: times.at(-1)!,
            body,
            limb,
            ...(input === undefined ? {} : { input: input.name }),
            keys,
            command: "warpEffector",
            ...(context.work === undefined ? {} : { work: context.work }),
          });
        if (!track.success) return track;
        certified = track.value;
        const lay: ReturnType<typeof prepareLayPreparedLimb> =
          prepareLayPreparedLimb(
            body,
            input === undefined ? track.value : { ...track.value, source: 0 },
          );
        return {
          ...track,
          value: (
            t: number,
          ): ReturnType<HumanFittedKeyProbe<IHumanLimbKey>> => {
            const under: ReturnType<typeof beneath> = sample(t);
            if (!under.success) return under;
            const moved: ReturnType<typeof shift> = shift(t, under.value);
            if (!moved.success) return moved;
            const { frame, point, posture }: IWarpSample = under.value;
            const shown: IAutoMovieMotionHumanPosture = lay(
              t,
              frame === undefined ? [] : [frame],
              posture,
            );
            const error: number = AutoMovieCoreVector3.distance(
              AutoMovieCoreVector3.add(point, moved.value),
              pointOf(posed(assemble(shown).pose)[tip]!),
            ) / AutoMovieCoreFilmTolerance.REFINEMENT;
            return error <= 1 ? error : {
              success: true,
              value: {
                error,
                fit: (): ReturnType<typeof fit> =>
                  fitKey(t, under.value, moved.value),
              },
            };
          },
        };
      },
    });
  const located = (finding: IAutoMovieMotionError): IAutoMovieMotionError =>
    finding.axis !== "to" || typeof finding.value !== "number"
      ? finding
      : {
          ...finding,
          axis: `${path}.props.target`,
          performer: context.subject,
          location: {
            ...finding.location,
            subject: context.subject,
            filmTime: context.offset + finding.value,
          },
        };
  if (placed.value === null) {
    const failure: ReturnType<typeof noHumanMotionValue> =
      noHumanMotionValue(placed);
    return withContactWarnings(
      { ...failure, errors: failure.errors.map(located) },
      { warnings },
    );
  }
  const part: IAutoMovieMotionHumanPreparedPart = prepareHumanPart({
    tracks: [certified!],
    inputs: input === undefined ? [] : [input],
  });
  warnings.push(...(placed.warnings ?? []));
  return withContactWarnings(placed.success
    ? { success: true, value: part }
    : {
        success: false,
        value: part,
        errors: placed.errors.map(located),
      }, { warnings });
}
