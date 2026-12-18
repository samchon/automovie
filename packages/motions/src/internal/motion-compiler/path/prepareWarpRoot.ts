import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreMotionWarp,
  AutoMovieCoreQuaternion,
  AutoMovieCoreTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartWarpRoot,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionWarp,
  IAutoMoviePlantChain,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { prepareAssembleSelectedHumanPosture } from "../../body-kinematics/prepareAssembleSelectedHumanPosture";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import type { IPrepareHumanAdaptiveKnotsPoint } from "../../posture-curves/IPrepareHumanAdaptiveKnotsPoint";
import { prepareHumanSeededKnotsResult } from "../../posture-curves/prepareHumanSeededKnotsResult";
import type { IHumanLimbKey } from "../../prepared-tracks/IHumanLimbKey";
import { prepareHumanLimbTrackResult } from "../../prepared-tracks/prepareHumanLimbTrackResult";
import { prepareHumanRootTrack } from "../../prepared-tracks/prepareHumanRootTrack";
import { prepareHumanBeneathObservation } from "../../reference-frames/prepareHumanBeneathObservation";
import { prepareLiveHumanFrame } from "../../reference-frames/prepareLiveHumanFrame";
import { readHumanPostureRootFrame } from "../../reference-frames/readHumanPostureRootFrame";
import type { IWarpCarry } from "./IWarpCarry";
import type { IWarpHeldLimb } from "./IWarpHeldLimb";
import type { IWarpRootSample } from "./IWarpRootSample";
import type { IWarpWindow } from "./IWarpWindow";
import { admitWarpWindow } from "./admitWarpWindow";
import { carryWarpPoint } from "./carryWarpPoint";
import { prepareWarpHeldLimbs } from "./prepareWarpHeldLimbs";
import { prepareWarpMovement } from "./prepareWarpMovement";
import { prepareWarpSkew } from "./prepareWarpSkew";

/**
 * Carry the whole motion beneath by its root so a point of it meets a target.
 *
 * The displacement at the landing grows over the window, after Witkin and
 * Popović, "Motion Warping" (SIGGRAPH 1995), and stays until the clock ends.
 * The body turns about world +Y only. Limbs held in the world are carried
 * along, and limbs that bear weight as the window opens stay where they bear.
 *
 * @param context The performer and the parts prepared beneath the warp.
 * @param phases The clock that names the window's instants.
 * @param props The target, the landing point, the window, the mode and the mask.
 * @param path The operand's address, for the findings.
 * @returns The root's track and one track for each carried limb, or the finding
 *   of a frame that cannot be read or a limb that cannot follow.
 */
export function prepareWarpRoot<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  phases: IAutoMovieMotionHumanPhases<Instant>,
  props: IAutoMovieMotionHumanPartWarpRoot<Instant>["props"],
  path: string,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  const window: ReturnType<typeof admitWarpWindow> = admitWarpWindow(
    context,
    phases,
    props,
    path,
  );
  if (!window.success) return window;
  const { start, land, mask }: IWarpWindow = window.value;
  const end: number = phases.end;
  const { body }: IAutoMovieMotionHumanActionContext = context;
  const warnings: IAutoMovieMotionError[] = [];
  const beneath: ReturnType<typeof prepareHumanBeneathObservation> =
    prepareHumanBeneathObservation(context, end);
  function observe(t: number): ReturnType<typeof beneath> {
    const observed: ReturnType<typeof beneath> = beneath(t);
    if (observed.success) warnings.push(...(observed.warnings ?? []));
    return observed.success ? { success: true, value: observed.value } : observed;
  }
  const landed: ReturnType<typeof beneath> = observe(land);
  if (!landed.success) return landed;
  const opened: ReturnType<typeof beneath> = observe(start);
  if (!opened.success) return withContactWarnings(opened, { warnings });
  function sample(t: number): ReturnType<typeof beneath> {
    return t === start ? opened : t === land ? landed : observe(t);
  }
  const opening: IAutoMovieRigidTransform = readHumanPostureRootFrame(
    opened.value,
  );
  const landing: IAutoMovieRigidTransform = readHumanPostureRootFrame(
    landed.value,
  );

  const arrival = (): IAutoMovieMotionHumanPosture => landed.value;
  const point: ReturnType<ReturnType<typeof prepareLiveHumanFrame>["at"]> =
    props.point === undefined
      ? { success: true, value: landing }
      : prepareLiveHumanFrame(context, props.point).at(arrival, land);
  if (!point.success) return withContactWarnings(point, { warnings });
  warnings.push(...(point.warnings ?? []));
  const target: ReturnType<typeof prepareLiveHumanFrame>["at"] =
    prepareLiveHumanFrame(context, props.target).at;
  const goal: ReturnType<typeof target> = target(arrival, land);
  if (!goal.success) return withContactWarnings(goal, { warnings });
  warnings.push(...(goal.warnings ?? []));

  const mode: IAutoMovieMotionWarp.Mode = props.mode ?? "displace";
  const travelled: ReturnType<typeof prepareWarpSkew> | undefined =
    mode === "skew"
      ? prepareWarpSkew((
          t: number,
        ): IAutoMovieResult<IAutoMovieVector3, IAutoMovieMotionError, null> => {
          const read: ReturnType<typeof beneath> = sample(t);
          return read.success
            ? {
                success: true,
                value: readHumanPostureRootFrame(read.value).position,
              }
            : read;
        }, start, land, context.offset)
      : undefined;
  if (travelled?.success === false)
    return withContactWarnings(travelled, { warnings });
  warnings.push(...(travelled?.warnings ?? []));
  const displacement: ReturnType<
    typeof AutoMovieCoreMotionWarp.prepareDisplacement
  > = AutoMovieCoreMotionWarp.prepareDisplacement(
    mask,
    props.point === undefined ? undefined : landing.position,
  );
  const turning: (t: number) => number = AutoMovieCoreMotionWarp.prepareTurn(
    start,
    land,
    mask?.rotationRate ?? 1,
  );
  const about: (angleDeg: number) => IAutoMovieQuaternion =
    AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  const movement: ReturnType<typeof prepareWarpMovement> = prepareWarpMovement({
    mode,
    opening: opening.position,
    landing: landing.position,
    start,
    land,
    skew: travelled?.value,
  });

  const parts: readonly IAutoMovieMotionHumanPreparedPart[] =
    context.beneath ?? [];
  const held: readonly IWarpHeldLimb[] = prepareWarpHeldLimbs(
    parts,
    start,
    end,
  );
  const chains: readonly IAutoMoviePlantChain[] = held.map(
    ({ limb }: IWarpHeldLimb): IAutoMoviePlantChain => body.chains[limb]!.chain,
  );
  const carriedBones:
    | ReturnType<typeof body.poseResolution.prepareBones>
    | undefined = held.length === 0
    ? undefined
    : body.poseResolution.prepareBones(chains.flatMap(
        ({ lower, effector }: IAutoMoviePlantChain): AutoMovieHumanoidBone[] =>
          [lower, effector],
      ));
  const assemble: ReturnType<typeof prepareAssembleSelectedHumanPosture> =
    prepareAssembleSelectedHumanPosture(body, body.skeleton.bones);

  const knots: ReturnType<typeof prepareHumanSeededKnotsResult<IWarpRootSample>> =
    prepareHumanSeededKnotsResult<IWarpRootSample>({
      start,
      end,
      tolerance: {
        kind: "absolute",
        absolute: AutoMovieCoreFilmTolerance.REFINEMENT,
      },
      requiredTimes: [
        land,
        ...parts
          .flatMap(({ tracks }: IAutoMovieMotionHumanPreparedPart) => tracks)
          .flatMap(
            (track: IAutoMovieMotionHumanPreparedTrack): readonly number[] =>
              track.type === "root" ? track.position.times : [],
          ),
        ...held.flatMap((limb: IWarpHeldLimb): number[] => [
          limb.start,
          limb.end,
        ]),
      ],
      evaluate(
        t: number,
      ): IAutoMovieResult<
        IPrepareHumanAdaptiveKnotsPoint<IWarpRootSample>,
        IAutoMovieMotionError,
        null
      > {
        const under: ReturnType<typeof beneath> = sample(t);
        if (!under.success) return under;
        const posture: IAutoMovieMotionHumanPosture = under.value;
        const aim: ReturnType<typeof target> = t >= land
          ? goal
          : target((): IAutoMovieMotionHumanPosture => posture, t);
        if (!aim.success) return aim;
        if (t < land) warnings.push(...(aim.warnings ?? []));
        const root: IAutoMovieRigidTransform =
          readHumanPostureRootFrame(posture);
        const warp: IAutoMovieMotionWarp.IDisplacement = displacement(
          point.value,
          aim.value,
        );
        const carry: IWarpCarry = {
          root,
          turn: about(warp.yaw * turning(t)),
          shift: movement(root.position, warp.translation, t),
        };
        const position: IAutoMovieVector3 = AutoMovieCoreVector3.add(
          root.position,
          carry.shift,
        );
        const rotation: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
          carry.turn,
          root.rotation,
        );
        const pose: IAutoMoviePose | undefined = carriedBones === undefined
          ? undefined
          : assemble(posture).pose;
        return {
          success: true,
          value: {
            values: [
              position.x,
              position.y,
              position.z,
              rotation.x,
              rotation.y,
              rotation.z,
              rotation.w,
            ],
            payload: {
              carry,
              root: { position, rotation },
              ...(pose === undefined ? {} : {
                pose: {
                  ...pose,
                  root: AutoMovieCoreTransform.of(position, rotation),
                },
                bones: carriedBones!.map(pose),
              }),
            },
          },
        };
      },
    });
  if (!knots.success) return withContactWarnings(knots, { warnings });
  const { times, payloads }: typeof knots.value = knots.value;

  const limbs: IAutoMovieMotionHumanPreparedLimb[] = [];
  for (const [index, limb] of held.entries()) {
    const { lower, effector }: IAutoMoviePlantChain = chains[index]!;
    const keys: IHumanLimbKey[] = times.flatMap(
      (time: number, i: number): IHumanLimbKey[] => {
        if (time < limb.start || limb.end < time) return [];
        const { carry, pose, bones }: IWarpRootSample = payloads[i]!;
        const tip: IAutoMovieResolvedBone =
          bones![AutoMovieCoreBoneIndex[effector]]!;
        const middle: IAutoMovieResolvedBone =
          bones![AutoMovieCoreBoneIndex[lower]]!;
        return [{
          type: time === limb.end ? "stop" : "pass",
          time,
          goal: {
            point: carryWarpPoint(carry, tip.worldPosition),
            rotation: AutoMovieCoreQuaternion.multiply(
              carry.turn,
              tip.worldRotation,
            ),
            bend: carryWarpPoint(carry, middle.worldPosition),
          },
          pose: pose!,
        }];
      },
    );
    const fitted: ReturnType<typeof prepareHumanLimbTrackResult> =
      prepareHumanLimbTrackResult({
        ...limb,
        body,
        keys,
        command: "warpRoot",
        ...(context.work === undefined ? {} : { work: context.work }),
      });
    if (!fitted.success) return withContactWarnings(fitted, { warnings });
    warnings.push(...(fitted.warnings ?? []));
    limbs.push(fitted.value);
  }

  const type = (i: number): "stop" | "pass" =>
    i === times.length - 1 ? "stop" : "pass";
  return withContactWarnings({ success: true, value: prepareHumanPart({
    tracks: [
      prepareHumanRootTrack({
        start,
        end,
        position: times.map((time: number, i: number) => ({
          type: type(i),
          time,
          value: payloads[i]!.root.position,
        })),
        rotation: times.map((time: number, i: number) => ({
          type: type(i),
          time,
          value: payloads[i]!.root.rotation,
        })),
      }),
      ...limbs,
    ],
  }) }, { warnings });
}
