import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionKeyChannels,
  AutoMovieEngineMotionKeyCurve,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRomTolerance,
  AutoMovieEngineVector3,
  type IAutoMovieEngineMotionKeyChannelScalar,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannel,
  IAutoMovieAngleRange,
  IAutoMovieJointConstraint,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanFitGoals,
  IAutoMovieMotionHumanGetUp,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanJoints,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedRoot,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanVariation,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readHumanBone } from "../body/internal/readHumanBone";
import { getUpPoses } from "../internal/floor-support/recovery/getUpPoses";
import { lieDownPoses } from "../internal/floor-support/recovery/lieDownPoses";
import { HUMAN_CHANNEL_ORDER } from "../compose/internal/HUMAN_CHANNEL_ORDER";
import { motionHumanChannel } from "../compose/internal/motionHumanChannel";
import type { IHumanGoalKey } from "../compose/prepared/IHumanGoalKey";
import type { IHumanTrackKeys } from "../compose/prepared/IHumanTrackKeys";
import { joinHumanParts } from "../internal/part-composition/joinHumanParts";
import { prepareHumanGoalTracks } from "../compose/prepared/prepareHumanGoalTracks";
import { prepareHumanJointTrack } from "../compose/prepared/prepareHumanJointTrack";
import { prepareHumanPart } from "../compose/prepared/prepareHumanPart";
import { prepareHumanRootTrack } from "../compose/prepared/prepareHumanRootTrack";
import { requireHumanKeyCurve } from "../compose/prepared/requireHumanKeyCurve";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { prepareReadPreparedRotation } from "../perform/internal/prepareReadPreparedRotation";
import { prepareReadPreparedVector } from "../perform/internal/prepareReadPreparedVector";
import { HumanHand } from "../posture/internal/HumanHand";
import { HumanHandShape } from "../posture/internal/HumanHandShape";
import type { IPrepareHumanFloorRestRest } from "../posture/internal/IPrepareHumanFloorRestRest";
import { humanPostureHeading } from "../posture/internal/humanPostureHeading";
import { humanPostureHeadingAngles } from "../posture/internal/humanPostureHeadingAngles";
import { prepareCarryHumanPosture } from "../posture/internal/prepareCarryHumanPosture";
import { prepareHipJoints } from "../posture/internal/prepareHipJoints";
import { prepareHumanBodyFitFit } from "../posture/internal/prepareHumanBodyFitFit";
import { prepareHumanFloorRest } from "../posture/internal/prepareHumanFloorRest";
import { prepareHumanFloorRestHeight } from "../posture/internal/prepareHumanFloorRestHeight";
import { prepareHumanFootOffset } from "../posture/internal/prepareHumanFootOffset";
import { prepareHumanSampledTrajectory } from "../posture/internal/prepareHumanSampledTrajectory";
import { prepareLowerHumanPosture } from "../posture/internal/prepareLowerHumanPosture";
import { prepareResolveHumanPosture } from "../posture/internal/prepareResolveHumanPosture";
import { turnHumanPosture } from "../posture/internal/turnHumanPosture";
import { AutoMovieMotionHumanBase } from "./AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "./AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanVariation } from "./AutoMovieMotionHumanVariation";
import { humanInfluenceKeys } from "./internal/humanInfluenceKeys";
import { prepareHumanExerciseKeys } from "./internal/prepareHumanExerciseKeys";
import { prepareHumanFrame } from "./internal/prepareHumanFrame";
import { prepareHumanPoseSupportCurve } from "./internal/prepareHumanPoseSupportCurve";

/**
 * Poses the whole body: key postures on the act's clock, angles added over
 * the posture before them, the root's keyed rigid placement off the feet, and
 * a lying body's attitude.
 *
 * These commands move the body. A base (`AutoMovieMotionHumanBase`) holds
 * what carries it. Keyed channels pass through their values at the named
 * instants with a continuous rate. A key marked `stop` has zero tangent.
 *
 * Use it when no mechanism owner states the movement: a stage pose, a startle,
 * a body tipping off its feet. Prefer the owner that names the mechanism, since
 * it keeps contacts and ranges for you: a planted lean is
 * `AutoMovieMotionHumanTrunk.lean`'s, a head roll
 * `AutoMovieMotionHumanLook.tilt`'s, a moving hand or foot
 * `AutoMovieMotionHumanReach`'s or `AutoMovieMotionHumanFoot`'s, and a
 * ballistic arc `AutoMovieMotionHumanFlight.ballistic`'s. A key is exactly
 * what the law states; skill and seed reach the owner only through an added
 * angle the law gives as a skill range (`add`).
 *
 * The example adds a startle's 20 degree neck flexion over a walk: the angle
 * rises from `start`, holds, and is gone by `end`, leaving the walk as it was.
 *
 * @example
 *   const startle = AutoMovieMotionHumanPose.add(context, {
 *     phases,
 *     from: "start",
 *     to: "end",
 *     angles: { neck: [20, 0, 0] },
 *   });
 */
export namespace AutoMovieMotionHumanPose {
  /**
   * Resolve a posture into the pose it shows: the root placed and turned, every
   * set joint clamped to the rig's range of motion, then each limb goal fitted
   * by the closed-form two-bone fit on its bend hint, legs before arms, and
   * each digit goal from the hand its arm placed.
   *
   * Use it to read a posture's bones in a law's own geometry, such as where a
   * key posture puts the hips or a hand before the law keys the next one. A
   * performance's displayed pose is read from the performance instead. Inputs:
   * `posture`, the posture; `base`, a pose whose joints stand for the bones the
   * posture neither sets nor solves, such as the entry pose, clinical zero when
   * absent (its root is ignored). Result: every rig bone's joint and the root,
   * a fresh pose. A limb goal out of reach is fitted as near as the limb
   * reaches, so read the result back where the reach matters. No refusal;
   * skill and seed change nothing here.
   *
   * Modeled on ozz-animation `LocalToModelJob` after Godot `TwoBoneIK3D` per limb.
   *
   * @param context The action's context.
   * @param base The pose for unset bones; clinical zero when absent.
   * @returns The reader of a posture: the pose.
   */
  export function prepareResolve(
    context: IAutoMovieMotionHumanActionContext,
    base?: IAutoMoviePose,
  ): (posture: IAutoMovieMotionHumanPosture) => IAutoMoviePose {
    const resolve: ReturnType<typeof prepareResolveHumanPosture> =
      prepareResolveHumanPosture(context.body);
    return (posture: IAutoMovieMotionHumanPosture): IAutoMoviePose =>
      resolve(posture, { base }).pose;
  }

  /**
   * A posture's root rotation: its heading (`yaw`) about world +Y, then its
   * `pitch` about the turned left axis and its `roll` about the turned forward
   * axis, degrees.
   *
   * Use it to turn a law's local geometry with the body, such as an offset
   * that rides the root. Read the angles back from a rotation with `angles`.
   * No refusal; skill and seed change nothing here.
   *
   * Modeled on Unity `Quaternion.Euler` (yaw, then pitch, then roll).
   *
   * @param posture The posture's heading, pitch and roll, degrees.
   * @returns The root's world rotation.
   */
  export function heading(
    posture: Pick<IAutoMovieMotionHumanPosture, "yaw" | "pitch" | "roll">,
  ): IAutoMovieQuaternion {
    return humanPostureHeading(posture);
  }

  /**
   * A root rotation's heading, pitch and roll, degrees, as `heading` composes
   * them.
   *
   * Modeled on Unity `Quaternion.eulerAngles`.
   *
   * No refusal; skill and seed change nothing here.
   *
   * @param rotation The root's world rotation.
   * @returns Its `yaw`, `pitch` and `roll`, degrees.
   */
  export function angles(
    rotation: IAutoMovieQuaternion,
  ): Pick<IAutoMovieMotionHumanPosture, "yaw" | "pitch" | "roll"> {
    const read: Pick<IAutoMovieMotionHumanPosture, "yaw" | "pitch" | "roll"> =
      humanPostureHeadingAngles(rotation);
    return { yaw: read.yaw, pitch: read.pitch, roll: read.roll };
  }

  /**
   * Lower a posture's root straight down until every planted leg reaches its
   * goal with its knee bent at least a least flexion: a standing body bends
   * its knees rather than lift a planted foot, the root adjustment of
   * footskate cleanup (Kovar, Schreiner and Gleicher 2002).
   *
   * Use it on a key posture whose root a law places by its own geometry, so a
   * planted foot stays planted; `Base` and `Step` lower their own roots. The
   * hips are read from the posture's root, heading and pelvis, so a turned or
   * listed pelvis counts. A leg whose goal lies horizontally beyond its reach
   * cannot be helped by lowering and is left as it is; check the result's legs
   * where that matters. Inputs: `knee`, the least knee flexion, degrees, 5°
   * when absent (the knee's greatest extension in stance, Perry and Burnfield
   * 2010, ch. 7, provisional). No refusal; skill and seed change nothing here.
   *
   * Modeled on Final IK `GrounderFBBIK`'s pelvis lowering over planted feet.
   *
   * @param context The action's context.
   * @param knee The least knee flexion, degrees; 5 when absent.
   * @returns The reader of a posture, whose legs with `planted` goals are kept
   *   reachable: the posture, its root lowered where needed, a fresh posture or
   *   the same one when nothing lowers.
   */
  export function prepareLower(
    context: IAutoMovieMotionHumanActionContext,
    knee?: number,
  ): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieMotionHumanPosture {
    return prepareLowerHumanPosture(context.body)(knee);
  }

  /**
   * Carry a posture rigidly with a frame that moved: its root and every limb
   * goal not attached to a bone go where the frame's motion takes them, and
   * its heading turns with the frame.
   *
   * Use it for a body a moving thing carries as it stands, such as a rider on
   * a car or a person on another's back, keyed once in the carrier's frame. A
   * goal attached to a bone rides that bone already and is kept. No refusal;
   * skill and seed change nothing here.
   *
   * Modeled on three.js `Object3D.attach`, the posture riding its carrier's frame.
   *
   * @param posture The posture when the frame was at `origin`.
   * @param origin The carrying frame then, world metres.
   * @returns The reader of the carrying frame at the instant read, world
   *   metres: the carried posture, a fresh posture.
   */
  export function prepareCarry(
    posture: IAutoMovieMotionHumanPosture,
    origin: IAutoMovieRigidTransform,
  ): (now: IAutoMovieRigidTransform) => IAutoMovieMotionHumanPosture {
    return prepareCarryHumanPosture(origin)(posture);
  }

  /**
   * Where a posture puts the two hip joints: they follow from its root, its
   * heading and its pelvis joint alone, so no other joint is posed.
   *
   * Use it to measure a leg's reach from a key posture, such as whether a
   * foothold lies within a leg's length of the hip. No refusal; skill and seed
   * change nothing here.
   *
   * Modeled on ozz-animation `LocalToModelJob` limited to the root and the hips.
   *
   * @param context The action's context.
   * @returns The reader of a posture: each hip joint, world metres.
   */
  export function prepareHips(
    context: IAutoMovieMotionHumanActionContext,
  ): (
    posture: IAutoMovieMotionHumanPosture,
  ) => Record<AutoMovieHumanSide, IAutoMovieVector3> {
    const hips: ReturnType<typeof prepareHipJoints> = prepareHipJoints(
      context.body,
    );
    return (
      posture: IAutoMovieMotionHumanPosture,
    ): Record<AutoMovieHumanSide, IAutoMovieVector3> =>
      hips(posture.root, humanPostureHeading(posture), posture.joints.hips);
  }

  /**
   * The rising key postures' joint angles, clinical degrees by bone, each a
   * stage `AutoMovieMotionHumanBase.getUp` passes through: `sit`, `squat`,
   * `prone`, `quadruped`, `halfKneel` (right knee leading; mirror it for the
   * left) and `stood` (provisional angles).
   *
   * Use them as a law's key postures for an act that passes through rising,
   * with `keys`; to get a body up from the floor, compose `Base.getUp`.
   */
  export const RISING: Readonly<
    Record<IAutoMovieMotionHumanGetUp.Stage, IAutoMovieMotionHumanJoints.Angles>
  > = {
    get sit(): IAutoMovieMotionHumanJoints.Angles {
      return getUpPoses.POSES.sit.joints;
    },
    get squat(): IAutoMovieMotionHumanJoints.Angles {
      return getUpPoses.POSES.squat.joints;
    },
    get prone(): IAutoMovieMotionHumanJoints.Angles {
      return getUpPoses.POSES.prone.joints;
    },
    get quadruped(): IAutoMovieMotionHumanJoints.Angles {
      return getUpPoses.POSES.quadruped.joints;
    },
    get halfKneel(): IAutoMovieMotionHumanJoints.Angles {
      return getUpPoses.POSES.halfKneel.joints;
    },
    get stood(): IAutoMovieMotionHumanJoints.Angles {
      return getUpPoses.POSES.stood.joints;
    },
  };

  /**
   * Fit a value a law computes at seconds as a prepared trajectory, so later reads
   * are a closed form instead of a recomputation.
   *
   * Knots are placed adaptively where the trajectory misses the value by more than
   * `tolerance` (AutoKnots, Vitenti et al. 2024), down to a finest spacing of
   * `step` seconds. A `mark` is a knot the trajectory passes without stopping; a
   * `break` splits the trajectory, at rest on both sides. Outside `[start, end]` the
   * trajectory holds its end values. No refusal.
   *
   * @param props The window, the value, its tolerance and its knots.
   * @returns The value at a second, one number per component.
   */
  export function trajectory(
    props: IAutoMovieMotionHumanPose.ITrajectory,
  ): (t: number) => number[] {
    return prepareHumanSampledTrajectory({
      start: props.start,
      end: props.end,
      sample: props.sample,
      tolerance: {
        kind: "absolute",
        absolute: props.tolerance ?? AutoMovieEngineFilmTolerance.REFINEMENT,
      },
      step: props.step ?? TRAJECTORY_STEP,
      ...(props.marks === undefined ? {} : { marks: props.marks }),
      ...(props.breaks === undefined ? {} : { breaks: props.breaks }),
    });
  }

  /**
   * The lying key postures' joint angles: on the back (`supine`), on the front
   * (`prone`) and on either side (`lateralLeft`, `lateralRight`), clinical
   * degrees by bone, the postures `AutoMovieMotionHumanBase.lieDown` lays a
   * body in (provisional angles).
   *
   * Use them as a law's key postures for an act that passes through lying, a
   * log roll, a turn over or a throw that lands a body, with `hold` or `lying`;
   * for laying a body down from its entry, compose `Base.lieDown` itself. Skill
   * and seed change nothing here.
   */
  export const LYING: Readonly<
    Record<
      "supine" | "prone" | "lateralLeft" | "lateralRight",
      IAutoMovieMotionHumanJoints.Angles
    >
  > = {
    get supine(): IAutoMovieMotionHumanJoints.Angles {
      return lieDownPoses.POSES.supine.joints;
    },
    get prone(): IAutoMovieMotionHumanJoints.Angles {
      return lieDownPoses.POSES.prone.joints;
    },
    get lateralLeft(): IAutoMovieMotionHumanJoints.Angles {
      return lieDownPoses.POSES.lateralLeft.joints;
    },
    get lateralRight(): IAutoMovieMotionHumanJoints.Angles {
      return lieDownPoses.POSES.lateralRight.joints;
    },
  };

  /**
   * Holds whole-body key postures at instants of the act and moves between
   * them.
   *
   * The root's position, the heading and tips (yaw, pitch, roll) and every
   * joint any key names pass through their values at the named instants.
   * The first and last keys and any key marked `stop` have zero tangent.
   * A joint a key leaves out is zero there. Keys that state a `lying` attitude move its
   * heading (the short way) and its turn (as far as the keys say) instead:
   * the rotation is keyed at each key's {@link lying} attitude and at even
   * seconds between keys where the heading or the turn would move more than a
   * quarter turn, so a log roll's half turns roll the way the keys say. The path never leaves a joint's range: each joint axis's extrema
   * on every segment are found at preparation (bracketed on a grid and refined
   * by Brent's method), and a path that passes the range is refused, never
   * clamped. A limb goal stands still: each limb either holds the same goal in
   * every key or none, since a moving goal is `AutoMovieMotionHumanReach`'s or
   * `AutoMovieMotionHumanFoot`'s.
   *
   * Use it for a held stage pose, a sequence of shapes the law states outright,
   * or a whole-body movement through named attitudes; for angles over whatever
   * the body already does use `add`, and to move the body off its feet with
   * the joints untouched use `root`. Root positions are metres and angles
   * degrees, in the world, as a posture holds them.
   *
   * With `support`, the posture is lifted or lowered along +Y so its
   * lowest collider lies at the support frame's height to film precision,
   * so a body rolling or lying down touches its floor or bed with whatever
   * part is lowest. With `pivot`, the keys' root X and Z are the named bone's
   * horizontal place, and each key's root moves so the bone stands on that
   * path, as a body rolling about its long axis keeps its pelvis over one spot
   * or carries it along the floor. Preparation evaluates the body's colliders
   * and bones at the posed keys and adds knots where the root path exceeds
   * the film's position resolution.
   *
   * The part is one replacing joint track per keyed bone whose channel is in
   * `channels` (every channel when absent), and one root track, the place and
   * the whole-body rotation, when `channels` holds `root`; each runs from the
   * first key's instant to the last's. The keys' whole-body rotation turns the
   * root track, each limb goal is one limb track that keeps it at every sample,
   * in its bone's frame when it is attached to one, and each digit goal is its
   * bones' joint tracks. It reports no defaults and emits no events.
   *
   * @param context The occurrence's context.
   * @param props The phases, the keys, the channels, the support and the
   *   pivot.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter`: on `keys` for fewer
   *   than two keys (fix: give at least two keys at rising instants); on
   *   `keys[i].time` for an instant not after the one before (fix: order the
   *   keys by their instants); on `keys[i].lying` for a key that states a
   *   lying attitude when the first does not, or the reverse (fix: give it in
   *   every key or in none); on `keys[i].posture.limbs` (or `.rotation`,
   *   `.digits`) for a limb goal, whole-body rotation or digit goal that
   *   differs from the first key's (fix: hold the same goals in every key and
   *   move a limb with `AutoMovieMotionHumanReach` or
   *   `AutoMovieMotionHumanFoot`); on `keys[i].posture` for the key nearest a
   *   second where a joint axis's path passes its range, with the overshoot in
   *   degrees and the range as feasible (fix: keep the keys' angles farther
   *   from the range's end, space the keys farther apart, or stop at the key
   *   with a second key of the same posture).
   * @throws {Error} When `support` names an entity or a site the performance
   *   does not have (`AutoMovieMotionHumanFrame.at`).
   */
  export function keys<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanPose.IKeys<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const times: readonly number[] = timed(props.phases, props.keys);
    const first: IAutoMovieMotionHumanPosture = props.keys[0]!.posture;
    const lain: boolean = props.keys[0]!.lying !== undefined;
    props.keys.forEach(
      (key: IAutoMovieMotionHumanPose.IKey<Instant>, i: number): void => {
        if ((key.lying !== undefined) !== lain)
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: `keys[${i}].lying`,
            value: key.lying,
            reason: lain
              ? "the first key states a lying attitude and this one does not"
              : "this key states a lying attitude and the first does not",
            fix: "give a lying attitude in every key or in none",
          });
        for (const field of ["limbs", "rotation", "digits"] as const)
          if (
            JSON.stringify(key.posture[field] ?? null) !==
            JSON.stringify(first[field] ?? null)
          )
            throw new AutoMovieMotionHumanRefusal({
              kind: "parameter",
              axis: `keys[${i}].posture.${field}`,
              value: key.posture[field],
              reason: `the key's ${field} differ from the first key's; a key posture moves its root, heading, tips and joints only`,
              fix: "hold the same limb goals in every key, and move a limb with Reach or Foot",
            });
      },
    );
    // Every key as one coordinate vector: the root's position, the heading
    // and tips (or a lying heading, turn and a spare zero), then each joint
    // any key names (zero where a key leaves it out), in the keys' own order,
    // so the spline is a closed form of them. A lying turn is not wrapped,
    // since a roll keeps adding turns.
    const bones: AutoMovieHumanoidBone[] = [];
    for (const key of props.keys)
      for (const bone of Object.keys(key.posture.joints) as AutoMovieHumanoidBone[])
        if (!bones.includes(bone)) bones.push(bone);
    const coordinates: number[][] = unwrapped(
      props.keys.map(
        (key: IAutoMovieMotionHumanPose.IKey<Instant>): number[] => [
          key.posture.root.x,
          key.posture.root.y,
          key.posture.root.z,
          ...(key.lying === undefined
            ? [key.posture.yaw, key.posture.pitch, key.posture.roll]
            : [key.lying.yaw, key.lying.turn, 0]),
          ...bones.flatMap((bone: AutoMovieHumanoidBone): number[] => [
            ...(key.posture.joints[bone] ?? ZERO),
          ]),
        ],
      ),
      lain ? [3] : [3, 4, 5],
    );
    // The attitude a coordinate vector holds.
    function attitude(
      x: readonly number[],
    ): Pick<IAutoMovieMotionHumanPosture, "yaw" | "pitch" | "roll"> {
      return lain
        ? lying({ yaw: x[3]!, turn: x[4]! })
        : { yaw: x[3]!, pitch: x[4]!, roll: x[5]! };
    }
    // The joints a coordinate vector holds.
    function joints(x: readonly number[]): IAutoMovieMotionHumanPosture["joints"] {
      const held: IAutoMovieMotionHumanPosture["joints"] = {};
      bones.forEach((bone: AutoMovieHumanoidBone, i: number): void => {
        held[bone] = [x[6 + 3 * i]!, x[7 + 3 * i]!, x[8 + 3 * i]!];
      });
      return held;
    }
    const last: number = times.length - 1;
    // The range bound and each prepared track use the same stops.
    const types: readonly ("stop" | "pass")[] = props.keys.map(
      (key: IAutoMovieMotionHumanPose.IKey<Instant>, k: number): "stop" | "pass" =>
        k === 0 || k === last || key.stop === true ? "stop" : "pass",
    );
    const spline: IViaPoints = prepareViaPoints(times, coordinates, types);
    admitRanges(context.body, times, spline, bones, props.keys);
    const channels: readonly AutoMovieMotionHumanChannel[] =
      props.channels ?? HUMAN_CHANNEL_ORDER;
    function keyed(x: readonly number[]): IAutoMovieMotionHumanPosture {
      return {
        ...first,
        root: { x: x[0]!, y: x[1]!, z: x[2]! },
        ...attitude(x),
        joints: joints(x),
      };
    }
    let postures: readonly IHumanGoalKey[] = coordinates.map(
      (x: readonly number[], k: number): IHumanGoalKey => ({
        type: types[k]!,
        time: times[k]!,
        posture: keyed(x),
      }),
    );
    // The rotation at each key, and at even seconds between two keys whose
    // heading, tips or turn move more than a quarter turn, so no rotation
    // segment turns half a turn, where the short way is undefined.
    const rotations: readonly AutoMovieEngineMotionKeyCurve.IRotationKey[] =
      coordinates.flatMap(
        (
          x: readonly number[],
          k: number,
        ): AutoMovieEngineMotionKeyCurve.IRotationKey[] => {
          const next: readonly number[] = coordinates[k + 1] ?? x;
          const start: number = times[k]!;
          const duration: number = (times[k + 1] ?? start) - start;
          const pieces: number = Math.max(
            1,
            Math.ceil(
              Math.max(
                ...[3, 4, 5].map((c: number): number =>
                  Math.abs(next[c]! - x[c]!),
                ),
              ) / QUARTER_TURN,
            ),
          );
          return Array.from(
            { length: pieces },
            (
              _unused: unknown,
              j: number,
            ): AutoMovieEngineMotionKeyCurve.IRotationKey => {
              const time: number = start + (duration * j) / pieces;
              return {
                type: j === 0 ? types[k]! : "pass",
                time,
                value: turnHumanPosture({
                  ...postures[k]!.posture,
                  ...attitude(j === 0 ? x : spline.at(time)),
                  limbs: {},
                }).rotation,
              };
            },
          );
        },
      );
    const start: number = times[0]!;
    const end: number = times[last]!;
    const roots: IAutoMovieMotionHumanPreparedRoot[] = [];
    if (channels.includes("root")) {
      const root: IAutoMovieMotionHumanPreparedRoot = prepareHumanRootTrack({
        start,
        end,
        position: postures.map(
          (key: IHumanGoalKey): AutoMovieEngineMotionKeyCurve.IVectorKey => ({
            type: key.type,
            time: key.time,
            value: turnHumanPosture({ ...key.posture, limbs: {} }).position,
          }),
        ),
        rotation: rotations,
      });
      if (props.support !== undefined || props.pivot !== undefined) {
        const keyedBones: readonly AutoMovieHumanoidBone[] = bones.filter(
          (bone: AutoMovieHumanoidBone): boolean =>
            channels.includes(motionHumanChannel(bone)),
        );
        const rest: ReturnType<typeof prepareHumanFloorRest> =
          prepareHumanFloorRest(context.body, props.pivot);
        const support: ((t: number) => IAutoMovieRigidTransform) | undefined =
          props.support === undefined
            ? undefined
            : prepareHumanFrame(context, props.support)().at;
        const rotation: (t: number) => IAutoMovieQuaternion =
          prepareReadPreparedRotation(root.rotation);
        const position: (t: number) => IAutoMovieVector3 =
          prepareReadPreparedVector(root.position);
        function displayed(t: number): IAutoMovieMotionHumanPosture {
          const posture: IAutoMovieMotionHumanPosture = keyed(spline.at(t));
          const joints: IAutoMovieMotionHumanPosture["joints"] = {
            ...context.entry.posture.joints,
          };
          for (const bone of keyedBones) joints[bone] = posture.joints[bone]!;
          return {
            ...posture,
            ...humanPostureHeadingAngles(rotation(t)),
            root: position(t),
            rotation: undefined,
            limbs: turnHumanPosture(posture).limbs,
            joints,
          };
        }
        root.position = prepareHumanPoseSupportCurve(
          times.filter((_time: number, i: number): boolean => types[i] === "stop"),
          root.rotation.times,
          (t: number): IAutoMovieVector3 => {
            const posture: IAutoMovieMotionHumanPosture = displayed(t);
            const rested: IPrepareHumanFloorRestRest = rest(posture);
            return {
              x: posture.root.x - (rested.pivot?.x ?? 0),
              y: support === undefined
                ? posture.root.y
                : rested.floor + support(t).position.y,
              z: posture.root.z - (rested.pivot?.z ?? 0),
            };
          },
        );
        const restedPosition: (t: number) => IAutoMovieVector3 =
          prepareReadPreparedVector(root.position);
        postures = postures.map((key: IHumanGoalKey): IHumanGoalKey => ({
          ...key,
          posture: { ...displayed(key.time), root: restedPosition(key.time) },
        }));
      }
      roots.push(root);
    }
    const goals: readonly IAutoMovieMotionHumanPreparedTrack[] =
      prepareHumanGoalTracks(context, postures, times[0]!, times[last]!);
    return prepareHumanPart({
      tracks: [
        ...roots,
        ...bones
          .map((bone: AutoMovieHumanoidBone, i: number): IAutoMovieMotionHumanPreparedJoint =>
            prepareHumanJointTrack({
              start: times[0]!,
              end: times[last]!,
              bone,
              blend: "replace",
              angles: coordinates.map(
                (
                  x: readonly number[],
                  k: number,
                ): AutoMovieEngineMotionKeyCurve.IVectorKey => ({
                  type: types[k]!,
                  time: times[k]!,
                  value: { x: x[6 + 3 * i]!, y: x[7 + 3 * i]!, z: x[8 + 3 * i]! },
                }),
              ),
            }),
          )
          .filter((track: IAutoMovieMotionHumanPreparedJoint): boolean =>
            channels.includes(motionHumanChannel(track.bone)),
          ),
        ...goals.filter((track: IAutoMovieMotionHumanPreparedTrack): boolean =>
          track.type === "limb"
            ? channels.includes(track.limb)
            : track.type === "joint" &&
              channels.includes(motionHumanChannel(track.bone)),
        ),
      ],
    });
  }

  /**
   * Prepare exercise postures, bearing windows and an existing one-hand grip.
   *
   * Without support, key the body over its entry root using clinical degrees
   * and a vertical lift scaled by stature. Omitted joints retain their entry
   * angles. With support, the postures guide Base's fit at keys and contact
   * boundaries. The fitted joint curves can drift from a station between keys.
   * Supply supported exercise parts as the action's base.
   *
   * A load follows the hand throughout the action. Its fingers keep their
   * entry grip, including at posture keys that author those digits.
   *
   * @see AutoMovieMotionHumanBase.support
   * @see AutoMovieMotionHumanCustody.carry
   * @param context The performer, displayed entry and staged prop readers.
   * @param props Keys and optional supports and load, on one action clock.
   * @returns Prepared tracks, contact windows and the retained hold.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` for invalid key timing,
   *   a free curve outside its joint range or an invalid support window.
   *   `reach` or `base` for an infeasible support fit. `affordance` when the
   *   hand does not hold the load at entry. `participant` for a missing hand.
   */
  export function exercise<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanPose.IExercise<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const { phases, support, load }: IAutoMovieMotionHumanPose.IExercise<Instant> = props;
    const carry: IAutoMovieMotionHumanPreparedPart | undefined =
      load === undefined
        ? undefined
        : AutoMovieMotionHumanCustody.carry<Instant | "start" | "end">(
            context,
            {
              phases,
              prop: load.prop,
              sides: [load.hand ?? "right"],
              start: "start",
              end: "end",
            },
          );
    // Source: AutoMovie f49a2d2e0, exercise/workout/WorkoutLoad.ts (one hand).
    const fingers: IAutoMovieMotionHumanPosture["joints"] | undefined =
      carry?.holds[0]?.fingers;
    const shapes: readonly IAutoMovieMotionHumanBase.ISupportKey<Instant>[] =
      fingers === undefined
        ? props.keys
        : props.keys.map(
            (key: IAutoMovieMotionHumanBase.ISupportKey<Instant>): IAutoMovieMotionHumanBase.ISupportKey<Instant> => ({
              ...key,
              posture: {
                ...key.posture,
                joints: { ...key.posture.joints, ...fingers },
              },
            }),
          );
    const posed: IAutoMovieMotionHumanPreparedPart =
      support === undefined
        ? keys(context, {
            phases,
            keys: prepareHumanExerciseKeys(context, shapes),
          })
        : AutoMovieMotionHumanBase.support(context, {
            ...support,
            phases,
            keys: shapes,
          });
    return carry === undefined ? posed : joinHumanParts([posed, carry]);
  }

  /**
   * The whole-body attitude of a lying body at a heading and a turn about its
   * own long axis.
   *
   * The supine body is turned a quarter turn back from standing about its
   * left-right axis and yawed to the heading; the turn then rolls it about
   * the root's +Y, its long axis: `Ry(yaw) Rx(-90) Ry(turn)`. Use it to key a
   * lying body's attitude in `keys`, as a turn over or a log roll does; read
   * a lying posture's own attitude with {@link lain}. Angles are degrees.
   *
   * No refusal; skill and seed change nothing here.
   *
   * @param props The heading and the turn.
   * @returns The posture's yaw, pitch and roll.
   */
  export function lying(
    props: IAutoMovieMotionHumanPose.ILying,
  ): Pick<IAutoMovieMotionHumanPosture, "yaw" | "pitch" | "roll"> {
    const about: (angleDeg: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle(UP);
    return humanPostureHeadingAngles(
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.multiply(about(props.yaw), LAID),
        about(props.turn),
      ),
    );
  }

  /**
   * The heading and the turn a lying posture shows: the inverse of
   * {@link lying}, the turn in (-180, 180].
   *
   * The heading is read from where the head points, the turn from where the
   * chest faces about that long axis. Angles are degrees.
   *
   * No refusal; skill and seed change nothing here.
   *
   * @param posture The lying posture's attitude.
   * @returns Its heading and turn.
   */
  export function lain(
    posture: Pick<IAutoMovieMotionHumanPosture, "yaw" | "pitch" | "roll">,
  ): IAutoMovieMotionHumanPose.ILying {
    const rotation: IAutoMovieQuaternion = humanPostureHeading(posture);
    const head: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      rotation,
      UP,
    );
    const chest: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      rotation,
      FORWARD,
    );
    const yaw: number = (Math.atan2(-head.x, -head.z) * 180) / Math.PI;
    const left: IAutoMovieVector3 = {
      x: Math.cos((yaw * Math.PI) / 180),
      y: 0,
      z: -Math.sin((yaw * Math.PI) / 180),
    };
    return {
      yaw,
      turn:
        (Math.atan2(AutoMovieEngineVector3.dot(chest, left), chest.y) * 180) /
        Math.PI,
    };
  }

  /**
   * The root height at which a posture rests on a level support: its lowest
   * collider touching the support frame's height, its limb goals set aside
   * so only its joint angles and attitude decide what touches.
   *
   * Use it to place a body that ends on the floor by another owner's path (a
   * thrown body landing on its back, a slide down a wall into a sit), where
   * `keys` with a `support` cannot rest it because another part drives the
   * root. The posture's own root height is ignored; its X and Z place it on
   * the support, which is read there at the action's start. Metres, world.
   * Skill and seed change nothing here.
   *
   * @example
   *   const height = AutoMovieMotionHumanPose.prepareRest(context, {
   *     support: { type: "surface", under: supine.root },
   *   });
   *   const y = height(supine);
   *
   * @param context The occurrence's context.
   * @param props The support.
   * @returns The reader of a posture: the root's world height.
   * @throws {Error} When `support` names an entity or a site the performance
   *   does not have (`AutoMovieMotionHumanFrame.at`).
   */
  export function prepareRest(
    context: IAutoMovieMotionHumanActionContext,
    props: Omit<IAutoMovieMotionHumanPose.IRest, "posture">,
  ): (posture: IAutoMovieMotionHumanPosture) => number {
    const height: ReturnType<typeof prepareHumanFloorRestHeight> =
      prepareHumanFloorRestHeight(context.body);
    const floor: number = prepareHumanFrame(context, props.support)().at(0)
      .position.y;
    return (posture: IAutoMovieMotionHumanPosture): number =>
      height(posture) + floor;
  }

  /**
   * Adds clinical angles over the posture before them through a window: a
   * startle's neck flexion, a fist's curl, a stage's angles over a fall.
   *
   * Each bone's `[flexion, abduction, twist]` is added to what the posture
   * before it holds, a bone it holds none for read as zero. The part is one
   * additive joint track per bone over the window, weighed by the phases'
   * influence (`IAutoMovieMotionHumanPhases.influence`): its ramps are
   * minimum-jerk (Flash and Hogan 1985), so the angles leave and return to the
   * posture before it. It claims no channel, reports no defaults and emits no
   * events.
   *
   * Use it to flavour an action another owner drives: a flinch over a walk, a
   * curled hand over a reach. For a whole pose stated outright use `keys`; for
   * a head roll use `AutoMovieMotionHumanLook.tilt`. Angles are degrees in
   * each bone's clinical axes; the evaluator clamps the sum into the joint's
   * range, so keep the added angles within what the posture beneath leaves,
   * or the joint stops at its end. An angle
   * given as a skill range is read once, at the performer's skill with their
   * style and the instance's scatter (`AutoMovieMotionHumanVariation.quantity`),
   * and reported in the part's `variations`; every other angle is as given.
   *
   * @param context The occurrence's context, whose performer reads a ranged
   *   angle.
   * @param props The phases, the window and the angles.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter`, as the phases'
   *   influence refuses its window: on `end` when it does not follow `start`, on
   *   `rise` or `fall` when the ramps exceed the window, on `peak` outside 0
   *   to 1 (fix: close the window after it opens, with ramps that fit and a
   *   peak from 0 to 1).
   */
  export function add<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanPose.IAdd<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const window: IHumanTrackKeys = humanInfluenceKeys(
      props.phases.influence(props),
    );
    const added: readonly IAdded[] = degrees(context, props.angles);
    return prepareHumanPart({
      tracks: added.map(
        ({ bone, angles }: IAdded): IAutoMovieMotionHumanPreparedJoint =>
          prepareHumanJointTrack({
            ...window,
            bone,
            blend: "add",
            angles: [
              {
                type: "stop",
                time: window.start,
                value: {
                  x: angles[0].value,
                  y: angles[1].value,
                  z: angles[2].value,
                },
              },
            ],
          }),
      ),
      variations: added.flatMap(
        ({ angles }: IAdded): IAutoMovieMotionHumanVariation.IUse[] =>
          angles.flatMap(({ uses }: IRead) => [...uses]),
      ),
    });
  }

  /**
   * Places the root rigidly along keys, keeping no plant: a body falling,
   * tipping or carried off its feet.
   *
   * Each key is the rig origin's position and the whole body's attitude, in
   * the root's placement as the act was entered (`frame: "entry"`, the
   * default) or in the world. The position and the attitude's heading and tips
   * (yaw, pitch, roll, each the short way round, so attitudes stay within one
   * chart: pitch within a quarter turn) move through the keys at their
   * instants on prepared key curves (`AutoMovieEngineMotionKeyCurve`): at rest
   * at the first and the last key unless a key declares a `velocity`, through
   * the others on their neighbours' slopes, every segment monotone. A key's
   * `velocity` (metres per second in the keys' frame, with `after` where a
   * push changes it) is the root path's tangent there: a push that leaves a
   * body coasting at constant speed, a brake to rest. The joints and limb
   * goals stay as the posture before it holds them.
   *
   * Use it for a fall, a tip, a lift or a carry, where nothing plants the
   * feet; a body travelling on its feet is `AutoMovieMotionHumanStep`'s, and a
   * free flight under gravity `AutoMovieMotionHumanFlight.ballistic`'s.
   * Positions are metres. Skill and seed change nothing here.
   *
   * The part is one root track, the place and the whole-body rotation, from
   * the first key's instant to the last's; the rotation turns the short way
   * between keys (`AutoMovieEngineMotionKeyCurve.prepareRotation`). It reports
   * no defaults and emits no events.
   *
   * @param context The occurrence's context; its entry posture is the `entry`
   *   frame.
   * @param props The phases, the keys and the frame.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter`: on `keys` for fewer
   *   than two keys (fix: give at least two keys at rising instants); on
   *   `keys[i].time` for an instant not after the one before (fix: order the
   *   keys by their instants); on `keys[i].velocity` for a velocity that
   *   would turn the path back between that key and a neighbour, with the
   *   rates the segment admits in the world (fix: declare a velocity in that
   *   range, or add a key where the motion turns).
   */
  export function root<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanPose.IRoot<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const times: readonly number[] = timed(props.phases, props.keys);
    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
    const base: IAutoMovieRigidTransform =
      (props.frame ?? "entry") === "entry"
        ? { position: entry.root, rotation: humanPostureHeading(entry) }
        : { position: ZERO_VECTOR, rotation: IDENTITY };
    // The keys in the world, fixed once.
    const placed: readonly IAutoMovieRigidTransform[] = props.keys.map(
      (key: IAutoMovieMotionHumanPose.IRootKey<Instant>): IAutoMovieRigidTransform => ({
        position: AutoMovieEngineVector3.add(
          base.position,
          AutoMovieEngineQuaternion.rotateVector(
            base.rotation,
            key.root.position,
          ),
        ),
        rotation: AutoMovieEngineQuaternion.normalize(
          AutoMovieEngineQuaternion.multiply(base.rotation, key.root.rotation),
        ),
      }),
    );
    // A key's declared velocity, turned from the keys' frame into the world.
    function toWorld(velocity: IAutoMovieVector3): IAutoMovieVector3 {
      return AutoMovieEngineQuaternion.rotateVector(base.rotation, velocity);
    }
    const last: number = times.length - 1;
    return prepareHumanPart({
      tracks: [
        prepareHumanRootTrack({
          start: times[0]!,
          end: times[last]!,
          position: placed.map(
            (
              key: IAutoMovieRigidTransform,
              k: number,
            ): AutoMovieEngineMotionKeyCurve.IVectorKey => {
              const velocity: IAutoMovieVector3 | undefined =
                props.keys[k]!.velocity;
              const after: IAutoMovieVector3 | undefined =
                props.keys[k]!.after;
              if (velocity !== undefined)
                return {
                  type: "velocity",
                  time: times[k]!,
                  value: key.position,
                  velocity: toWorld(velocity),
                  ...(after === undefined ? {} : { after: toWorld(after) }),
                };
              return {
                type: k === 0 || k === last ? "stop" : "pass",
                time: times[k]!,
                value: key.position,
              };
            },
          ),
          rotation: placed.map(
            (
              key: IAutoMovieRigidTransform,
              k: number,
            ): AutoMovieEngineMotionKeyCurve.IRotationKey => ({
              type: k === 0 || k === last ? "stop" : "pass",
              time: times[k]!,
              value: key.rotation,
            }),
          ),
        }),
      ],
    });
  }

  /**
   * Fits one static whole-body posture to its supports and its measured
   * relations: every hold exactly on its target, every included angle at a
   * value drawn from its measured range, and the centre of mass a drawn
   * distance behind a frame, solved together over the whole body within its
   * joint ranges.
   *
   * Use it to find a set stance a law then moves into: a sprinter's set on
   * the blocks, a four-point stance, a brace against a wall. It returns a
   * posture and moves nothing; give it to `AutoMovieMotionHumanBase.hang` as a
   * stance's `prefer` (whose holds are the same, so the hang lands on it
   * exactly) or key it with `keys`. For a reach that only has to be within
   * range use `AutoMovieMotionHumanReach.measure`; for a body hanging on
   * holds without measured angles, `Base.hang` alone.
   *
   * Inputs:
   *
   * - `holds`: at least one hand, foot or knee on a target frame whose origin
   *   is the contact point and whose +Y is the surface's outward normal, read
   *   at the act's start. A foot lays its sole socket (`point`, the sole's
   *   middle when absent) on the origin with the foot turned to the frame; a
   *   hand lays its surface (`surface`, the palm when absent) on the origin
   *   facing into the frame; a knee sets its joint on the origin. `slide`
   *   frees the frame's axes the contact may move along.
   * - `angles`: included angles between landmarks (a bone's origin, or the
   *   mean of several), each a measured range in degrees drawn for this
   *   performer and occurrence (`AutoMovieMotionHumanVariation.quantity`).
   * - `centre`: the centre of mass `behind` metres behind `of`'s origin along
   *   its -Z on the floor, drawn the same way.
   * - `seed`: the posture the solve starts from, near the one wanted; the
   *   entry posture when absent. `hands`: each hand's shape during the fit.
   *
   * Result: the fitted posture (root, attitude and joints; its limb goals
   * cleared, since the joints carry the holds) and the draws it used, for the
   * part's `variations`. The fit is solved at the ranges' nominal values
   * first, so a refusal never depends on the seed; when the drawn values
   * cannot all be met together, the nominal fit is returned with its values.
   *
   * Refusals, judged at the nominal values:
   *
   * - `parameter` (axis `holds`) for no hold; give at least one;
   * - `reach` (axis `holds[i]`) for the hold missed most when no posture meets
   *   every row; bring the holds within the body's reach of one another;
   * - `parameter` (axis `angles[i].degrees`) for the angle missed most, and
   *   (axis `centre.behind`) for the centre, when the holds are met but they
   *   are not; widen the measured ranges or move the holds.
   *
   * Variation: each angle and the centre distance are drawn per performer and
   * occurrence, so two sprinters set at slightly different knees.
   *
   * Source: the static multi-contact posture problem solved by sequential
   * convex programming within the joint ranges (Bouyarmane and Kheddar 2010;
   * Wright and Tenny 2004).
   *
   * @example
   *   const set = AutoMovieMotionHumanPose.fit(context, {
   *     holds: [
   *       { effector: { type: "foot", side: "left", point: "ball" }, target: frontPlate },
   *       { effector: { type: "hand", side: "left", surface: "indexPad" }, target: line },
   *     ],
   *     angles: [{ at: [[{ bone: "leftUpperLeg" }], [{ bone: "leftLowerLeg" }], [{ bone: "leftFoot" }]], degrees: frontKnee }],
   *   });
   *
   * @param context The occurrence's context; its body is fitted and its entry
   *   seeds the solve.
   * @param props The holds, the angles, the centre, the seed and the hands.
   * @returns The fitted posture and its draws.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` or `reach`, as above.
   */
  export function fit(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanPose.IFit,
  ): IAutoMovieMotionHumanPose.IFitted {
    if (props.holds.length === 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "holds",
        value: 0,
        reason: "a fit needs a support to stand on",
        fix: "give at least one hold",
      });
    const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
    const targets: IAutoMovieMotionHumanBodyFitTypes.ITarget[] = props.holds.map(
      (hold: IAutoMovieMotionHumanPose.IFitHold): IAutoMovieMotionHumanBodyFitTypes.ITarget =>
        fitTarget(context, hold, props.hands),
    );
    const seed: IAutoMovieMotionHumanPosture = props.seed ?? context.entry.posture;
    const resolved: IAutoMoviePose = prepareResolveHumanPosture(body)(
      seed,
    ).pose;
    const fitting: ReturnType<typeof prepareHumanBodyFitFit> =
      prepareHumanBodyFitFit({ body });
    const angles: IAutoMovieMotionHumanPosture["joints"] = {};
    for (const joint of resolved.joints)
      angles[joint.bone] = [
        joint.flexion ?? 0,
        joint.abduction ?? 0,
        joint.twist ?? 0,
      ];
    const posture: IAutoMovieMotionHumanPosture = {
      ...seed,
      joints: {
        ...angles,
        ...(props.hands?.left === undefined
          ? {}
          : HumanHandShape("left", props.hands.left)),
        ...(props.hands?.right === undefined
          ? {}
          : HumanHandShape("right", props.hands.right)),
      },
      limbs: {},
    };
    // The centre's frame on the floor: its origin and its heading.
    const centreFrame: IAutoMovieRigidTransform | undefined =
      props.centre === undefined
        ? undefined
        : prepareHumanFrame(context, props.centre.of)().at(0);
    const ahead: IAutoMovieVector3 | undefined =
      centreFrame === undefined
        ? undefined
        : AutoMovieEngineVector3.normalize({
            ...AutoMovieEngineQuaternion.rotateVector(centreFrame.rotation, {
              x: 0,
              y: 0,
              z: 1,
            }),
            y: 0,
          });
    function solve(
      angles: readonly number[],
      behind: number | undefined,
    ): IAutoMovieMotionHumanBodyFitTypes.IResult {
      return fitting({
        posture,
        targets,
        angles: (props.angles ?? []).map(
          (
            angle: IAutoMovieMotionHumanPose.IFitAngle,
            i: number,
          ): IAutoMovieMotionHumanFitGoals.IAngle => ({
            points: angle.at,
            degrees: { type: "exact", value: angles[i]! },
          }),
        ),
        ...(centreFrame === undefined || ahead === undefined || behind === undefined
          ? {}
          : {
              centre: {
                point: AutoMovieEngineVector3.addScaled(
                  centreFrame.position,
                  ahead,
                  -behind,
                ),
                axes: [{ type: "direction", direction: ahead }],
              },
            }),
      });
    }
    // The nominal values decide feasibility; the draws only move a feasible
    // fit, so a refusal never depends on the seed.
    function nominal(
      range: IAutoMovieMotionHumanVariation.IRange,
    ): IAutoMovieMotionHumanVariation.IQuantified {
      const { scatter: _scatter, ...still } = range;
      return AutoMovieMotionHumanVariation.quantity(context, { range: still });
    }
    const steady: IAutoMovieMotionHumanVariation.IQuantified[] = [
      ...(props.angles ?? []).map(
        (angle: IAutoMovieMotionHumanPose.IFitAngle): IAutoMovieMotionHumanVariation.IQuantified =>
          nominal(angle.degrees),
      ),
      ...(props.centre === undefined ? [] : [nominal(props.centre.behind)]),
    ];
    const drawn: IAutoMovieMotionHumanVariation.IQuantified[] = [
      ...(props.angles ?? []).map(
        (angle: IAutoMovieMotionHumanPose.IFitAngle): IAutoMovieMotionHumanVariation.IQuantified =>
          AutoMovieMotionHumanVariation.quantity(context, { range: angle.degrees }),
      ),
      ...(props.centre === undefined
        ? []
        : [AutoMovieMotionHumanVariation.quantity(context, { range: props.centre.behind })]),
    ];
    const count: number = props.angles?.length ?? 0;
    function values(
      quantities: readonly IAutoMovieMotionHumanVariation.IQuantified[],
    ): [number[], number | undefined] {
      return [
        quantities.slice(0, count).map(
          (q: IAutoMovieMotionHumanVariation.IQuantified): number => q.value,
        ),
        props.centre === undefined ? undefined : quantities[count]!.value,
      ];
    }
    const base: IAutoMovieMotionHumanBodyFitTypes.IResult = solve(
      ...values(steady),
    );
    if (!base.feasible) refuse(props, base);
    const same: boolean = drawn.every(
      (q: IAutoMovieMotionHumanVariation.IQuantified, i: number): boolean =>
        q.value === steady[i]!.value,
    );
    const varied: IAutoMovieMotionHumanBodyFitTypes.IResult | undefined = same
      ? undefined
      : solve(...values(drawn));
    const chosen: [IAutoMovieMotionHumanBodyFitTypes.IResult, IAutoMovieMotionHumanVariation.IQuantified[]] =
      varied !== undefined && varied.feasible
        ? [varied, drawn]
        : [base, steady];
    return {
      posture: { ...chosen[0].posture, limbs: {} },
      uses: chosen[1].map(
        (q: IAutoMovieMotionHumanVariation.IQuantified): IAutoMovieMotionHumanVariation.IUse => q.use,
      ),
    };
  }
}

/*
 * A fit's hold as the body fit's target: the effector's contact point on its
 * bone, held at the hold frame's origin on every axis the hold does not let
 * slide; a foot turned to the frame, a hand's surface facing into it.
 */
function fitTarget(
  context: IAutoMovieMotionHumanActionContext,
  hold: IAutoMovieMotionHumanPose.IFitHold,
  hands: IAutoMovieMotionHumanPose.IFit["hands"],
): IAutoMovieMotionHumanBodyFitTypes.ITarget {
  const frame: IAutoMovieRigidTransform = prepareHumanFrame(
    context,
    hold.target,
  )().at(0);
  const slide: readonly ("x" | "y" | "z")[] = hold.slide ?? [];
  const axes: ("x" | "y" | "z")[] = (["x", "y", "z"] as const).filter(
    (axis: "x" | "y" | "z"): boolean => !slide.includes(axis),
  );
  const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const effector: IAutoMovieMotionHumanPose.IFitHold["effector"] = hold.effector;
  const left: boolean = effector.side === "left";
  if (effector.type === "foot")
    return {
      bone: left ? "leftFoot" : "rightFoot",
      point: prepareHumanFootOffset(
        context.body,
        effector.side,
        effector.point ?? "sole",
      )(),
      frame,
      goal: origin,
      axes,
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    };
  if (effector.type === "hand") {
    const surface: IAutoMovieMotionHumanHand.IFrame = HumanHand.prepareOffset(
      context.body,
      effector.side,
      effector.surface ?? "palm",
      (left ? hands?.left : hands?.right) ?? "relaxed",
    )();
    return {
      bone: left ? "leftHand" : "rightHand",
      point: surface.point,
      frame,
      goal: origin,
      axes,
      // The surface's outward normal faces into the frame it presses on.
      normal: { local: surface.normal, world: { x: 0, y: -1, z: 0 } },
    };
  }
  return {
    bone: left ? "leftLowerLeg" : "rightLowerLeg",
    frame,
    goal: origin,
    axes,
  };
}

/*
 * Refuse an infeasible nominal fit by the row it misses most: a hold the
 * holds' residuals name when one is missed, else the angle or the centre.
 */
function refuse(
  props: IAutoMovieMotionHumanPose.IFit,
  result: IAutoMovieMotionHumanBodyFitTypes.IResult,
): never {
  const contacts: readonly number[] = result.residuals.map(
    (r: IAutoMovieMotionHumanBodyFitTypes.IResidual): number => r.point,
  );
  const worst: number = contacts.reduce(
    (best: number, value: number, i: number): number =>
      value > (contacts[best] ?? -Infinity) ? i : best,
    0,
  );
  const angleWorst: number = result.angles.reduce(
    (best: number, value: number, i: number): number =>
      Math.abs(value) > Math.abs(result.angles[best] ?? 0) ? i : best,
    0,
  );
  const angleMiss: number = Math.abs(result.angles[angleWorst] ?? 0);
  const centreMiss: number = result.centre;
  const missed: string = `contacts ${contacts.map((c: number): string => c.toFixed(2)).join(", ")} mm; angles ${result.angles.map((a: number): string => a.toFixed(2)).join(", ")} degrees; centre ${centreMiss.toFixed(2)} mm`;
  if ((contacts[worst] ?? 0) > FIT_CONTACT)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: `holds[${worst}]`,
      value: contacts[worst]!,
      reason: `no posture within the joint ranges meets every hold and measured relation together (${missed})`,
      fix: "bring the holds within the body's reach of one another",
    });
  if (props.centre !== undefined && centreMiss > angleMiss * FIT_CENTRE_PER_DEGREE)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "centre.behind",
      value: props.centre.behind.key,
      reason: `the holds leave the centre of mass ${centreMiss.toFixed(1)} mm from its measured place (${missed})`,
      fix: "widen the measured range or move the holds",
    });
  throw new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis: `angles[${angleWorst}].degrees`,
    value: props.angles?.[angleWorst]?.degrees.key ?? null,
    reason: `the holds leave the angle ${angleMiss.toFixed(1)} degrees from its measured value (${missed})`,
    fix: "widen the measured range or move the holds",
  });
}

/*
 * A hold missed by more than this many millimetres is the refusal's cause:
 * one millimetre, below a displayed pixel at any framing.
 */
const FIT_CONTACT: number = 1;

/*
 * Millimetres of centre miss weighed against one degree of angle miss when
 * both are missed: a degree at a 0.4 m limb moves its end about 7 mm.
 */
const FIT_CENTRE_PER_DEGREE: number = 7;

/*
 * The most a keyed rotation turns between two of its keys, degrees: a
 * quarter turn, well short of the half turn where the short way is undefined.
 */
const QUARTER_TURN: number = 90;

/*
 * How far past a range end a path may lie before it is refused, degrees: the
 * engine's joint-limit tolerance, so a key authored at the end itself passes.
 */
const RANGE_TOLERANCE: number = AutoMovieEngineRomTolerance;

/*
 * The finest knot spacing a fitted trajectory takes by default, seconds: the
 * display's 120 Hz grid, the finest frame a trajectory is read at.
 */
const TRAJECTORY_STEP: number = 1 / 120;

/*
 * The angles of a bone the posture holds none for.
 */
const ZERO: readonly [number, number, number] = [0, 0, 0];

/*
 * The angles in degrees, each ranged angle read once at the performer's skill
 * (`AutoMovieMotionHumanVariation.quantity`), with its reading.
 */
function degrees(
  context: IAutoMovieMotionHumanActionContext,
  angles: IAutoMovieMotionHumanPose.Angles,
): IAdded[] {
  function read(angle: IAutoMovieMotionHumanPose.Angle): IRead {
    if (typeof angle === "number") return { value: angle, uses: [] };
    const quantified: IAutoMovieMotionHumanVariation.IQuantified =
      AutoMovieMotionHumanVariation.quantity(context, { range: angle });
    return { value: quantified.value, uses: [quantified.use] };
  }
  return (
    Object.entries(angles) as [
      AutoMovieHumanoidBone,
      readonly [
        IAutoMovieMotionHumanPose.Angle,
        IAutoMovieMotionHumanPose.Angle,
        IAutoMovieMotionHumanPose.Angle,
      ],
    ][]
  ).map(
    ([bone, triple]): IAdded => ({
      bone,
      angles: [read(triple[0]), read(triple[1]), read(triple[2])],
    }),
  );
}

/* An angle, degrees, and the readings it took. */
interface IRead {
  value: number;
  uses: readonly IAutoMovieMotionHumanVariation.IUse[];
}

/* A bone and the angles added to it. */
interface IAdded {
  bone: AutoMovieHumanoidBone;
  angles: readonly [IRead, IRead, IRead];
}

/*
 * The world origin and the identity attitude, the `world` frame.
 */
const ZERO_VECTOR: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/*
 * The body's axes at rest: up the long axis (+Y), across to its left (+X) and
 * forward out of its chest (+Z).
 */
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const ACROSS: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const FORWARD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

/* The quarter turn back that lays a standing body down. */
const LAID: IAutoMovieQuaternion =
  AutoMovieEngineQuaternion.prepareAxisAngle(ACROSS)(-90);

/*
 * A key's instant, which every keyed command orders.
 */
interface IKeyed<Instant extends string> {
  time: Instant;
}

/*
 * The keys' seconds, refused when there are fewer than two or an instant does
 * not come after the one before.
 */
function timed<Instant extends string>(
  phases: IAutoMovieMotionHumanPhases<Instant>,
  keys: readonly IKeyed<Instant>[],
): number[] {
  if (keys.length < 2)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "keys",
      value: keys.length,
      feasible: { kind: "range", minimum: 2, maximum: null, unit: "" },
      reason: `${keys.length} key cannot make a movement`,
      fix: "give at least two keys at rising instants",
    });
  const times: number[] = keys.map((key: IKeyed<Instant>): number =>
    phases.time(key.time),
  );
  times.forEach((time: number, i: number): void => {
    if (i > 0 && !(time > times[i - 1]!))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: `keys[${i}].time`,
        value: keys[i]!.time,
        feasible: {
          kind: "range",
          minimum: times[i - 1]!,
          maximum: null,
          unit: "s",
          open: "minimum",
        },
        reason: `"${keys[i]!.time}" falls at ${time} s, not after the key before at ${times[i - 1]} s`,
        fix: "order the keys by their instants, each after the one before",
      });
  });
  return times;
}

/*
 * The path through key coordinates at their seconds, one prepared key curve
 * per coordinate (`AutoMovieEngineMotionKeyCurve`): at rest at stops and
 * through pass keys on modified Akima tangents limited to the
 * Fritsch-Carlson region, so every segment between two keys is monotone and a
 * coordinate never overshoots a key it turns back at (`primitives/evaluation.md`,
 * "Curves between keys"; Fritsch and Carlson 1980). Planned once; each read
 * is one binary search over the key seconds and one cubic per coordinate.
 */
function prepareViaPoints(
  times: readonly number[],
  coordinates: readonly (readonly number[])[],
  types: readonly ("stop" | "pass")[],
): IViaPoints {
  type Interpolation = IAutoMovieEngineMotionKeyChannelScalar["interpolation"];
  const interpolation: Interpolation = types.map(
    (type: "stop" | "pass"): Interpolation[number] => ({ type }),
  );
  const channels: IAutoMovieEngineMotionKeyChannelScalar[] = (
    coordinates[0] ?? []
  ).map(
    (_: number, c: number): IAutoMovieEngineMotionKeyChannelScalar => ({
      type: "scalar",
      values: coordinates.map((row: readonly number[]): number => row[c]!),
      interpolation,
    }),
  );
  const prepared = requireHumanKeyCurve(
    AutoMovieEngineMotionKeyChannels.prepare({ times, channels, peak: false }),
  );
  const curves: readonly AutoMovieEngineMotionKeyCurve.IPrepared[] =
    prepared.channels;
  interface IValueSelection {
    readonly channel: number;
    readonly demand: "value";
  }
  const at: (time: number) => readonly number[] = requireHumanKeyCurve(
    prepared.prepareRead(curves.map(
      (_: AutoMovieEngineMotionKeyCurve.IPrepared, channel: number): IValueSelection =>
        ({ channel, demand: "value" }),
    )),
  );
  return { at, curves };
}

/*
 * A path through key coordinates (`prepareViaPoints`): its coordinates at a
 * second and each coordinate's prepared range certificate.
 */
interface IViaPoints {
  at: (t: number) => readonly number[];
  readonly curves: readonly AutoMovieEngineMotionKeyCurve.IPrepared[];
}

/*
 * Refuse a key path whose joint coordinate passes its joint's range between
 * the keys, with no sampling: each segment is a cubic Hermite, whose Bernstein
 * control points are its ends and the ends moved a third of the segment along
 * their tangents (Farin 2002, Curves and Surfaces for CAGD, 5th ed., section
 * 7.5), and a Bezier curve lies in the convex hull of its control points
 * (section 4.2), so a segment whose control points all lie in the range stays
 * in it. The test is sufficient, not necessary, so a failing segment is split
 * once at its middle (de Casteljau) and each half tested again, as Drake bounds
 * a trajectory's B-spline control points (`AddPositionBounds`,
 * kinematic_trajectory_optimization.cc, lines 647-690). A segment still failing
 * is refused, never clamped, since a clamp would change the authored pose.
 */
function admitRanges(
  body: IAutoMovieMotionHumanActionContext["body"],
  times: readonly number[],
  path: IViaPoints,
  bones: readonly AutoMovieHumanoidBone[],
  keyed: readonly IKeyed<string>[],
): void {
  bones.forEach((bone: AutoMovieHumanoidBone, b: number): void => {
    const limits: IAutoMovieJointConstraint | null =
      AutoMovieEngineKinematics.getConstraint(
        bone,
        readHumanBone(body, bone)?.constraint ?? null,
      );
    ([0, 1, 2] as const).forEach((axis: 0 | 1 | 2): void => {
      const range: IAutoMovieAngleRange | null | undefined =
        axis === 0
          ? limits?.flexion
          : axis === 1
            ? limits?.abduction
            : limits?.twist;
      if (range === null || range === undefined) return;
      const least: number = range.min - RANGE_TOLERANCE;
      const most: number = range.max + RANGE_TOLERANCE;
      const name: string =
        axis === 0 ? "flexion" : axis === 1 ? "abduction" : "twist";
      const curve: AutoMovieEngineMotionKeyCurve.IPrepared =
        path.curves[6 + 3 * b + axis]!;
      const certification: AutoMovieEngineMotionKeyCurve.IWithin =
        curve.within({ low: least, high: most });
      if (certification.within) return;
      for (const [s, certified] of certification.segments.entries()) {
        if (certified) continue;
        const { range: hull }: AutoMovieEngineMotionKeyCurve.IScalarSegment =
          curve.segments[s]!;
        const high: boolean = hull.high > most;
        const reached: number = high ? hull.high : hull.low;
        const nearest: number =
          Math.abs(reached - curve.at(times[s]!)) <=
          Math.abs(reached - curve.at(times[s + 1]!))
            ? s
            : s + 1;
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: `keys[${nearest}].posture`,
          value: keyed[nearest]!.time,
          feasible: {
            kind: "range",
            minimum: range.min,
            maximum: range.max,
            unit: "degrees",
          },
          reason: `between "${keyed[s]!.time}" and "${keyed[s + 1]!.time}" the ${bone}'s ${name} may reach ${reached.toFixed(2)} degrees, past its ${high ? "maximum" : "minimum"} of ${(high ? range.max : range.min).toFixed(2)}`,
          fix: "keep the keys' angles farther from the range's end, space the keys farther apart, or stop at the key with a second key of the same posture",
        });
      }
    });
  });
}

/*
 * Key coordinates with the given angle columns kept in one chart: each key's
 * angle moved by whole turns to lie within half a turn of the key before, so
 * the path between two headings is the short way round.
 */
function unwrapped(
  coordinates: readonly (readonly number[])[],
  angles: readonly number[],
): number[][] {
  const out: number[][] = coordinates.map((x: readonly number[]): number[] => [
    ...x,
  ]);
  for (let k: number = 1; k < out.length; ++k)
    for (const c of angles)
      out[k]![c] =
        out[k]![c]! - 360 * Math.round((out[k]![c]! - out[k - 1]![c]!) / 360);
  return out;
}
