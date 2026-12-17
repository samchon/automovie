import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreMotionSecondary,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieConstraintError,
  IAutoMovieJointPose,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanSecondary,
  IAutoMovieMotionInfluence,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieSecondaryChain,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_KEY_FINEST } from "../../action-preparation/HUMAN_KEY_FINEST";
import { prepareFrameHumanBone } from "../../action-preparation/prepareFrameHumanBone";
import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { prepareAssembleHumanPosture } from "../../body-kinematics/prepareAssembleHumanPosture";
import { defaultsNumber } from "../../defaults/defaultsNumber";
import type { IHumanMotionFinding } from "../../human-refusal-diagnostics/IHumanMotionFinding";
import { humanValidationFailure } from "../../human-refusal-diagnostics/humanValidationFailure";
import { toHumanMotionError } from "../../human-refusal-diagnostics/toHumanMotionError";
import { humanInfluenceKeys } from "../../motion-influence/humanInfluenceKeys";
import { prepareClampPreparedJoint } from "../../prepared-track-sampling/prepareClampPreparedJoint";
import type { IHumanTrackKeys } from "../../prepared-tracks/IHumanTrackKeys";
import { prepareHumanJointTrack } from "../../prepared-tracks/prepareHumanJointTrack";
import { prepareHumanBeneathObservation } from "../../reference-frames/prepareHumanBeneathObservation";

/**
 * Let a limp chain of bones swing after its driver in the parts beneath.
 *
 * The chain's shape on its driver as the window opens is its rest. Each tip is
 * a mass on a damped spring to its carriage, as `_process_joints` of Godot
 * 7c97c297 (scene/3d/spring_bone_simulator_3d.cpp, MIT) has it; Core solves
 * the spring exactly between the driver's knots
 * (`AutoMovieCoreMotionSecondary.prepareObserved`). The knots are as close as
 * a body's motion resolves, and the joints are keyed at each.
 *
 * @param context The performer and the parts prepared beneath the operation.
 * @param phases The clock that names the window.
 * @param props The chain, its driver, its response and the window.
 * @param path The operand's address, for the findings.
 * @returns The chain's joint tracks. When the driver can no longer be read, the
 *   failure keeps the swing solved until then.
 */
export function prepareFollow<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  phases: IAutoMovieMotionHumanPhases<Instant>,
  props: Omit<IAutoMovieMotionHumanSecondary.IFollow<Instant>, "phases">,
  path: string,
): IAutoMovieResult<
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPreparedPart | null
> {
  const { body }: IAutoMovieMotionHumanActionContext = context;
  const { chain, driver }: typeof props = props;
  const frequency: IAutoMovieMotionHumanDefault.INumbered | undefined =
    props.frequency === undefined
      ? defaultsNumber(context, { key: "secondary.frequency" })
      : undefined;
  const damping: IAutoMovieMotionHumanDefault.INumbered | undefined =
    props.damping === undefined
      ? defaultsNumber(context, { key: "secondary.damping" })
      : undefined;
  const hertz: number = props.frequency ?? frequency!.value;
  const ratio: number = props.damping ?? damping!.value;
  const findings: readonly IHumanMotionFinding[] = [
    ...admitChain(body, driver, chain, path),
    ...admitResponse(hertz, ratio, path),
  ];
  const influence: IAutoMovieResult<IAutoMovieMotionInfluence, IAutoMovieMotionError, null> =
    phases.influence({ start: props.start, end: props.end });
  if (findings.length > 0 || !influence.success)
    return {
      ...influence,
      success: false,
      value: null,
      errors: [
        ...humanValidationFailure(context, findings).errors,
        ...(influence.success ? [] : influence.errors),
      ],
    };
  const warnings: IAutoMovieMotionError[] = [...(influence.warnings ?? [])];
  const window: IHumanTrackKeys = humanInfluenceKeys(influence.value);

  const beneath: ReturnType<typeof prepareHumanBeneathObservation> =
    prepareHumanBeneathObservation(context);
  const assemble: ReturnType<typeof prepareAssembleHumanPosture> =
    prepareAssembleHumanPosture(body);
  const driverOf: ReturnType<typeof prepareFrameHumanBone> =
    prepareFrameHumanBone(body, driver);
  function place(
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieSkeletonPoseResolution.IReading {
    return body.poseResolution.read(assemble(posture).pose);
  }
  const first: ReturnType<typeof beneath> = beneath(window.start);
  if (!first.success)
    return { ...first, warnings: [...warnings, ...(first.warnings ?? [])] };
  const opening: IAutoMovieSkeletonPoseResolution.IReading = place(first.value);
  const opened: IAutoMovieRigidTransform = driverOf(opening);
  const local: (point: IAutoMovieVector3) => IAutoMovieVector3 =
    AutoMovieCoreRigidTransform.prepareLocalPoint(opened);
  const links: readonly IAutoMovieRigidTransform[] = chain.map(
    (bone: AutoMovieHumanoidBone): IAutoMovieRigidTransform =>
      prepareFrameHumanBone(body, bone)(opening),
  );

  const knots: IKnot[] = [];
  const solved: AutoMovieCoreMotionSecondary.IObservedResult<IAutoMovieMotionError> =
    AutoMovieCoreMotionSecondary.prepareObserved<IAutoMovieMotionError>({
      root: local(links[0]!.position),
      joints: chain.map(
        (
          bone: AutoMovieHumanoidBone,
          i: number,
        ): IAutoMovieSecondaryChain.IJoint => ({
          tip: local(links[i + 1]?.position ?? readTip(body, bone, opening)),
          frequency: hertz,
          damping: ratio,
          gravity: 0,
          radius: 0,
        }),
      ),
      observeAnchor: (
        time: number,
      ): IAutoMovieResult<IAutoMovieTransform, IAutoMovieMotionError, null> => {
        const read: ReturnType<typeof beneath> = beneath(time);
        if (!read.success) return read;
        const frame: IAutoMovieRigidTransform = driverOf(place(read.value));
        const anchor: IAutoMovieTransform = {
          translation: frame.position,
          rotation: frame.rotation,
          scale: { x: 1, y: 1, z: 1 },
        };
        knots.push({ time, anchor });
        return { ...read, value: anchor };
      },
      start: window.start,
      end: window.end,
      step: HUMAN_KEY_FINEST,
    });
  function locate(
    source: IAutoMovieConstraintError | IAutoMovieMotionError,
  ): IAutoMovieMotionError {
    return source.domain === "motion"
      ? source
      : toHumanMotionError(
          {
            performer: context.subject,
            kind: "parameter",
            axis: `${path}.props.chain`,
            value: chain,
            reason: source.reason,
            fix: source.fix,
            source,
            feasible: source.feasible ?? null,
          },
          context.offset + window.start,
        );
  }
  warnings.push(...(solved.warnings?.map(locate) ?? []));
  const told: { warnings?: IAutoMovieMotionError[] } =
    warnings.length === 0 ? {} : { warnings };
  if (solved.value === null)
    return { success: false, value: null, errors: solved.errors.map(locate), ...told };

  const { sample, end }: AutoMovieCoreMotionSecondary.IObservedPrepared = solved.value;
  const swing: ReturnType<typeof prepareSwing> = prepareSwing(
    body,
    chain,
    links.map((link: IAutoMovieRigidTransform): IAutoMovieQuaternion =>
      AutoMovieCoreQuaternion.multiply(
        AutoMovieCoreQuaternion.inverse(opened.rotation),
        link.rotation,
      )),
  );
  const keys: readonly (readonly IAutoMovieJointPose[])[] = knots.map(
    ({ time, anchor }: IKnot): readonly IAutoMovieJointPose[] =>
      swing(anchor.rotation, sample(time, anchor)),
  );
  const value: IAutoMovieMotionHumanPreparedPart = prepareHumanPart({
    tracks: chain.map((
      bone: AutoMovieHumanoidBone,
      i: number,
    ): IAutoMovieMotionHumanPreparedTrack =>
      prepareHumanJointTrack({
        ...window,
        end,
        bone,
        blend: "replace",
        angles: keys.map((joints: readonly IAutoMovieJointPose[], k: number) => {
          const { flexion, abduction, twist }: IAutoMovieJointPose = joints[i]!;
          return {
            type: "pass",
            time: knots[k]!.time,
            value: { x: flexion ?? 0, y: abduction ?? 0, z: twist ?? 0 },
          };
        }),
      })),
    defaults: [frequency, damping].flatMap(
      (
        read: IAutoMovieMotionHumanDefault.INumbered | undefined,
      ): readonly IAutoMovieMotionHumanDefault.IUse[] =>
        read === undefined ? [] : [read.use],
    ),
  });
  return solved.success
    ? { success: true, value, ...told }
    : { success: false, value, errors: solved.errors.map(locate), ...told };
}

/** Require an ordered chain of children attached to the driving bone. */
function admitChain(
  body: IAutoMovieMotionHumanBody,
  driver: AutoMovieHumanoidBone,
  chain: readonly AutoMovieHumanoidBone[],
  path: string,
): readonly IHumanMotionFinding[] {
  if (chain.length === 0)
    return [{
      kind: "parameter",
      axis: `${path}.props.chain`,
      value: chain,
      reason: "a follow needs at least one bone to swing",
      fix: "name the chain's bones from the driver outward",
    }];
  return chain.flatMap((
    id: AutoMovieHumanoidBone,
    i: number,
  ): readonly IHumanMotionFinding[] => {
    const parent: AutoMovieHumanoidBone = chain[i - 1] ?? driver;
    const found: IAutoMovieBone | undefined = body.skeleton.bones.find(
      (bone: IAutoMovieBone): boolean => bone.bone === id,
    );
    return found?.parent === parent ? [] : [{
      kind: "parameter",
      axis: `${path}.props.chain[${i}]`,
      value: id,
      reason: found === undefined
        ? `the body has no bone ${id}`
        : `${id} hangs from ${found.parent ?? "nothing"}, not from ${parent}`,
      fix: "name the chain's bones in order, each the child of the one before, the first a child of the driver",
    }];
  });
}

/** Require a spring that pulls back and a damper that takes energy out. */
function admitResponse(
  hertz: number,
  ratio: number,
  path: string,
): readonly IHumanMotionFinding[] {
  return [
    ...(hertz > 0 ? [] : [{
      kind: "parameter",
      axis: `${path}.props.frequency`,
      value: hertz,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: null,
        unit: "Hz",
        open: "minimum",
      },
      reason: `a chain cannot follow at a natural frequency of ${hertz} Hz`,
      fix: "give a positive natural frequency",
    } as const]),
    ...(ratio >= 0 ? [] : [{
      kind: "parameter",
      axis: `${path}.props.damping`,
      value: ratio,
      feasible: { kind: "range", minimum: 0, maximum: null, unit: "" },
      reason: `a damping ratio of ${ratio} feeds the swing instead of damping it`,
      fix: "give a damping ratio of 0 or more: 1 settles without overshoot",
    } as const]),
  ];
}

/**
 * Read the tip of a chain's last bone: the middle of its children's origins,
 * or for a leaf the point along its own axis as far as it lies from its parent.
 */
function readTip(
  body: IAutoMovieMotionHumanBody,
  last: AutoMovieHumanoidBone,
  bones: IAutoMovieSkeletonPoseResolution.IReading,
): IAutoMovieVector3 {
  const children: readonly IAutoMovieVector3[] = body.skeleton.bones
    .filter((bone: IAutoMovieBone): boolean => bone.parent === last)
    .map(({ bone }: IAutoMovieBone): IAutoMovieVector3 =>
      prepareFrameHumanBone(body, bone)(bones).position);
  return children.length > 0
    ? AutoMovieCoreVector3.mean(children)
    : AutoMovieCoreRigidTransform.preparePoint(
        prepareFrameHumanBone(body, last)(bones),
      )({
        x: 0,
        y: AutoMovieCoreVector3.length(
          body.bones[AutoMovieCoreBoneIndex[last]]!.rest.translation,
        ),
        z: 0,
      });
}

/**
 * Prepare the joints that display a swing: each bone's world rotation is its
 * swing on its carried rest, read in its parent's frame and kept in its range.
 */
function prepareSwing(
  body: IAutoMovieMotionHumanBody,
  chain: readonly AutoMovieHumanoidBone[],
  rests: readonly IAutoMovieQuaternion[],
): (
  driver: IAutoMovieQuaternion,
  pose: IAutoMovieSecondaryChain.IPose,
) => readonly IAutoMovieJointPose[] {
  const links: readonly ILink[] = chain.map(
    (bone: AutoMovieHumanoidBone, i: number): ILink => ({
      carried: rests[i]!,
      rest: body.bones[AutoMovieCoreBoneIndex[bone]]!.rest.rotation,
      clamp: prepareClampPreparedJoint(body, bone),
    }),
  );
  return (
    driver: IAutoMovieQuaternion,
    pose: IAutoMovieSecondaryChain.IPose,
  ): readonly IAutoMovieJointPose[] => {
    let parent: IAutoMovieQuaternion = driver;
    return links.map(
      ({ carried, rest, clamp }: ILink, i: number): IAutoMovieJointPose => {
        const world: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
          pose.segments[i]!.swing,
          AutoMovieCoreQuaternion.multiply(driver, carried),
        );
        const joint: IAutoMovieJointPose = clamp(
          AutoMovieCoreQuaternion.normalize(
            AutoMovieCoreQuaternion.multiply(
              AutoMovieCoreQuaternion.inverse(
                AutoMovieCoreQuaternion.multiply(parent, rest),
              ),
              world,
            ),
          ),
        );
        parent = world;
        return joint;
      },
    );
  };
}

/** A second the driver was read at, and where it was. */
interface IKnot {
  time: number;
  anchor: IAutoMovieTransform;
}

/** A bone of the chain. */
interface ILink {
  /** Its rest rotation in the driver's frame as the window opens. */
  carried: IAutoMovieQuaternion;

  /** Its own rest under its parent. */
  rest: IAutoMovieQuaternion;

  /** Its record at a rotation, kept in its range. */
  clamp: ReturnType<typeof prepareClampPreparedJoint>;
}
