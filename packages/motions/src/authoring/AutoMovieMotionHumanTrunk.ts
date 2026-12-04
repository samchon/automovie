import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineGravity,
  AutoMovieEngineHumanoidJointAxes,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
  AutoMovieEngineMotionChain,
  AutoMovieEngineMotionStack,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieFitDigitToTarget,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieJointPose,
  IAutoMovieMotionChain,
  IAutoMovieMotionChainFabrik,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanEffectorHead,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanJoints,
  IAutoMovieMotionHumanLimits,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanTrunk,
  IAutoMovieMotionHumanTrunkKnee,
  IAutoMovieMotionHumanTrunkTarget,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionInfluence,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_TRUNK_POSE_RHYTHM } from "../compose/internal/HUMAN_TRUNK_POSE_RHYTHM";
import type { HumanReachTrajectoryRead } from "../compose/internal/HumanReachTrajectoryRead";
import type { HumanTrunkPoseKneeAtShare } from "../compose/internal/HumanTrunkPoseKneeAtShare";
import type { IHumanChainPlaced } from "../compose/internal/IHumanChainPlaced";
import type { IHumanChainPrepared } from "../compose/internal/IHumanChainPrepared";
import type { IHumanTrunkPoseCrouchFit } from "../compose/internal/IHumanTrunkPoseCrouchFit";
import type { IHumanTrunkPoseKneeAngles } from "../compose/internal/IHumanTrunkPoseKneeAngles";
import type { IHumanTrunkPoseSpinal } from "../compose/internal/IHumanTrunkPoseSpinal";
import type { IHumanTrunkPoseWrist } from "../compose/internal/IHumanTrunkPoseWrist";
import { humanChainBetween } from "../compose/internal/humanChainBetween";
import { humanTrunkPoseKneeInclineReach } from "../compose/internal/humanTrunkPoseKneeInclineReach";
import { placeHumanRoot } from "../compose/internal/placeHumanRoot";
import { prepareHumanChain } from "../compose/internal/prepareHumanChain";
import { prepareHumanChainPlace } from "../compose/internal/prepareHumanChainPlace";
import { prepareHumanChainWrite } from "../compose/internal/prepareHumanChainWrite";
import { prepareHumanHeadShare } from "../compose/internal/prepareHumanHeadShare";
import { prepareHumanRangeLimit } from "../compose/internal/prepareHumanRangeLimit";
import { prepareHumanReachTrajectoryArm } from "../internal/reach-placement/prepareHumanReachTrajectoryArm";
import { prepareHumanTrunkPoseAbout } from "../compose/internal/prepareHumanTrunkPoseAbout";
import { prepareHumanTrunkPoseBalanced } from "../compose/internal/prepareHumanTrunkPoseBalanced";
import { prepareHumanTrunkPoseBend } from "../compose/internal/prepareHumanTrunkPoseBend";
import { prepareHumanTrunkPoseBendRoom } from "../compose/internal/prepareHumanTrunkPoseBendRoom";
import { prepareHumanTrunkPoseCrouch } from "../compose/internal/prepareHumanTrunkPoseCrouch";
import { prepareHumanTrunkPoseCrouched } from "../compose/internal/prepareHumanTrunkPoseCrouched";
import { prepareHumanTrunkPoseHingeNearest } from "../compose/internal/prepareHumanTrunkPoseHingeNearest";
import {
  prepareHumanTrunkPoseHingeRanges,
} from "../compose/internal/prepareHumanTrunkPoseHingeRanges";
import { prepareHumanTrunkPoseKneeAngles } from "../compose/internal/prepareHumanTrunkPoseKneeAngles";
import { prepareHumanTrunkPoseKneeLegs } from "../compose/internal/prepareHumanTrunkPoseKneeLegs";
import { prepareHumanTrunkPoseLean } from "../compose/internal/prepareHumanTrunkPoseLean";
import { prepareHumanTrunkPosePelvisPitch } from "../compose/internal/prepareHumanTrunkPosePelvisPitch";
import { prepareHumanTrunkPosePelvisRoom } from "../compose/internal/prepareHumanTrunkPosePelvisRoom";
import { prepareHumanTrunkPosePivot } from "../compose/internal/prepareHumanTrunkPosePivot";
import { prepareHumanTrunkPoseSettle } from "../compose/internal/prepareHumanTrunkPoseSettle";
import { prepareHumanTrunkPoseTip } from "../compose/internal/prepareHumanTrunkPoseTip";
import { prepareHumanTrunkPoseTwist } from "../compose/internal/prepareHumanTrunkPoseTwist";
import { prepareHumanTrunkPoseTwistRoom } from "../compose/internal/prepareHumanTrunkPoseTwistRoom";
import type { IHumanChangeKey } from "../compose/prepared/IHumanChangeKey";
import { joinHumanParts } from "../internal/part-composition/joinHumanParts";
import { prepareHumanChange } from "../compose/prepared/prepareHumanChange";
import { prepareHumanJointChange } from "../compose/prepared/prepareHumanJointChange";
import { prepareHumanPart } from "../compose/prepared/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { humanPostureHeading } from "../posture/internal/humanPostureHeading";
import { prepareAuthoredHumanTrunkPose } from "../posture/internal/prepareAuthoredHumanTrunkPose";
import { prepareHumanFrameLocal } from "../posture/internal/prepareHumanFrameLocal";
import { preparePoseBones } from "../posture/internal/preparePoseBones";
import { AutoMovieMotionHumanDefaults } from "./AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanLimits } from "./AutoMovieMotionHumanLimits";
import { AutoMovieMotionHumanVariation } from "./AutoMovieMotionHumanVariation";
import type { IInfluenceKeyTime } from "./internal/IInfluenceKeyTime";
import { influenceKeyTimes } from "./internal/influenceKeyTimes";
import { prepareHumanBeneath } from "./internal/prepareHumanBeneath";
import { prepareHumanFrame } from "./internal/prepareHumanFrame";
import { prepareReadHumanStance } from "./internal/prepareReadHumanStance";
import { prepareTrunkHeadClearance } from "./internal/prepareTrunkHeadClearance";
import { prepareTrunkHeadHangingArms } from "./internal/prepareTrunkHeadHangingArms";
import { prepareTrunkHeadRecourse } from "./internal/prepareTrunkHeadRecourse";

/**
 * Moves the body above the legs: a lean, a turn about the vertical, a crouch
 * into the knees, a bow from the hips, a head brought onto a contact, a
 * counterbalance under a limb held out, and the one lean an act needs to keep
 * its goals within reach.
 *
 * Use it whenever the trunk moves over planted feet. A body leaving its feet (a
 * fall, a tip, a carry) is `AutoMovieMotionHumanPose.root`'s; the gaze and a
 * head roll with no contact are `AutoMovieMotionHumanLook`'s, while a head that
 * touches something (a kiss, a chin on a shoulder) is `head`'s; angles added to
 * a few joints with no trunk geometry are `AutoMovieMotionHumanPose.add`'s.
 *
 * To anticipate a later movement, set `prepares` on a lean, crouch, bow or
 * counterbalance. The part opens by the performer's postural lead before that
 * movement (Aruin and Latash 1995, longer for an elite), still reaches full
 * weight at the original instant, and reports its lead in `variations`.
 *
 * Every command takes the act's phases and an influence over two of their
 * instants. Its angle, depth or shift at a second is the stated value times the
 * influence's weight there, minimum-jerk on each ramp (Flash and Hogan 1985),
 * so it starts from the posture it is given, holds its value times the peak
 * between the ramps, and is gone by the window's close. The planted legs keep
 * their goals throughout: a command that moves the hips lowers the root until
 * both legs reach their feet, so the feet stay on their plants.
 *
 * The lean, the turn, the crouch and the bow claim their channels exclusively,
 * as primitives: an act holds at most one of them on the trunk at a time. The
 * counterbalance and `within` are modifiers, so they adjust whatever the
 * primitives left. A lean that keeps goals within reach is never solved by the
 * command that asks it: the command lists its goals in its part's `leans`, and
 * `AutoMovieMotionHumanAuthoring.act` solves one `within` over every part's
 * goals.
 *
 * The spine's share of a lean comes from the defaults `trunk.share.lumbar`,
 * `trunk.share.thoracic` and `trunk.share.cervical` (Esola et al. 1996, Spine
 * 21:71), a turn's split from `trunk.twist.lumbar` and `trunk.twist.thoracic`,
 * a knee crouch's ankle, heel lift and joint timing from the `crouch.*` keys,
 * and the reach a goal may use from `reach.margin` when the goal states none;
 * each part reports the defaults it read.
 *
 * The example leans 15 degrees forward over the act's hold, the spine and
 * pelvis sharing it by the lumbopelvic rhythm, rising from the approach and
 * gone by the end.
 *
 * @example
 *   const lean = AutoMovieMotionHumanTrunk.lean(context, {
 *     phases,
 *     start: "approach",
 *     end: "end",
 *     toward: { type: "heading", azimuth: 0 },
 *     angle: 15,
 *   });
 */
export namespace AutoMovieMotionHumanTrunk {
  /**
   * Read an entry-relative pitch key for a support fit.
   *
   * The key keeps the entry's joints and roll, and leaves yaw and lift
   * unchanged. Positive angles pitch the trunk forward or backward as stated.
   *
   * @param context The entry posture the key is relative to.
   * @param props The pitch direction and angle in degrees, or the entry key.
   * @returns The preferred pose before the supporting contacts are fitted.
   */
  export function pitchKey(
    context: IAutoMovieMotionHumanActionContext,
    props?: IPitchKey,
  ): IAutoMovieMotionHumanExerciseKey.IKey {
    const { joints, pitch, roll }: IAutoMovieMotionHumanPosture =
      context.entry.posture;
    return {
      joints,
      pitch:
        props === undefined
          ? pitch
          : pitch + (props.direction === "backward" ? -props.degrees : props.degrees),
      roll,
      yaw: 0,
      lift: 0,
    };
  }

  /** The direction and size of an entry-relative pitch. */
  export interface IPitchKey {
    /** Which way the trunk pitches about the hips. */
    direction: "forward" | "backward";

    /** The angular offset in degrees. */
    degrees: number;
  }

  /** Bows the selected joints by a share of their remaining flexion. */
  export function prepareRemainingFlexion(
    bones: readonly AutoMovieHumanoidBone[],
  ): (
    posture: IAutoMovieMotionHumanPosture,
  ) => (share: number) => IAutoMovieMotionHumanPosture {
    const limits = bones.flatMap((bone) => {
      const limit = prepareHumanRangeLimit(bone)("flexion");
      return limit === null ? [] : [{ bone, limit }];
    });
    return (posture) => {
      const bends = limits.map(({ bone, limit }) => {
        const angles = posture.joints[bone] ?? [0, 0, 0];
        return { bone, angles, room: Math.max(0, limit - angles[0]) };
      });
      return (share) => {
        const joints = { ...posture.joints };
        for (const { bone, angles, room } of bends)
          joints[bone] = [angles[0] + share * room, angles[1], angles[2]];
        return { ...posture, joints };
      };
    };
  }

  /**
   * Finds the least admitted lean whose shoulder reaches the target's
   * lateral line and lies within reach, or uses the lean limit.
   *
   * Within the nonnegative angle range from zero to `limit`, the combined
   * lateral-line and reach conditions must stay true once met. The
   * shoulder reader gives the world point for a trial angle in degrees.
   *
   * @param props The shoulder reader, world target, outward side, reach in
   *   metres and maximum lean in degrees.
   * @returns Zero when upright reaches, otherwise the first admitted angle
   *   to the film's angular refinement, or the limit.
   */
  export function lateralReach(props: {
    shoulder: (degrees: number) => IAutoMovieVector3;
    target: IAutoMovieVector3;
    side: -1 | 1;
    reach: number;
    limit: number;
  }): number {
    const fits = (degrees: number): boolean => {
      const shoulder = props.shoulder(degrees);
      return (
        props.side * (shoulder.x - props.target.x) >= 0 &&
        AutoMovieEngineVector3.distance(shoulder, props.target) <= props.reach
      );
    };
    if (props.limit === 0 || fits(0)) return 0;
    let low: number = 0;
    let high: number = props.limit;
    if (!fits(high)) return high;
    while (high - low > AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE) {
      const middle: number = (low + high) / 2;
      if (fits(middle)) high = middle;
      else low = middle;
    }
    return high;
  }

  /**
   * Leans the trunk along a direction by an angle, or by the least lean that
   * keeps goals within reach.
   *
   * Use it for a lean over planted feet: a recoil from a threat (`toward` a
   * target with `away`, `share: "hips"`), a lean toward a listener, a lean that
   * lets the hands reach a table (`within`). For a deep forward bend from the
   * hips use `bow`; for sinking into the knees use `crouch`; for a body tipping
   * off its feet use `AutoMovieMotionHumanPose.root`.
   *
   * With `toward` and `angle`, the lean is shared between the pelvis and the
   * spine as `share` says (`rhythm` when absent: the lumbopelvic rhythm of
   * Esola et al. 1996 forward, a pelvic tilt in any other direction), and the
   * hips travel `shift` metres along it. With `toward` and `shift` and no
   * angle, the hips travel with the trunk upright: a weight shift over planted
   * feet. A direction read from a target is the horizontal direction from the
   * hips to the target's origin, measured on the posture at the window's
   * opening when `frozen` and at every second when `live`. With `within`, the
   * command lists the goals in its part's `leans`, with the window's opening,
   * full weight, last full weight and close as their `start`, `time`,
   * `holdEnd` and `end`; the act's `within` solves them.
   *
   * The stated lean is a primitive on the root and the trunk, and on the head
   * when the spine share gives the cervical joint a weight; another part may
   * not claim those channels over the window. A lean with a spine share reports
   * the defaults `trunk.share.lumbar`, `trunk.share.thoracic` and
   * `trunk.share.cervical`. The part names no events.
   *
   * @param context The occurrence's context.
   * @param props The phases, the window, the direction and angle, the share,
   *   the hips' travel and the goals kept within reach.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter`: on `toward` or `angle`
   *   when only one of the two is given (fix: give both, or neither with goals
   *   in `within`), or when neither is given with no goals (fix: give a
   *   direction and an angle, or the goals); on `angle` when it is not positive
   *   (fix: give a positive angle and point `toward` where the lean goes), or
   *   when the share's joints cannot take it from the posture at the window's
   *   opening, with `feasible` the largest angle they take along that direction
   *   (fix: lean less, or use `share: "hips"`); with `share: "ankles"`, when
   *   the planted ankles' dorsiflexion (forward) or plantar flexion (backward)
   *   room from that posture is less than the tilt along the facing, with
   *   `feasible` that room (fix: lean less, or share the lean with the hips).
   * A back or chest goal places the upper back or sternum.
   */
  export function lean<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanTrunk.ILean<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const { influence, variations } = led(
      context,
      props,
      props.phases.influence(props),
    );
    // A lean against a steady force takes the angle whose tangent is the
    // force's share on this body over the body's weight.
    const angle: number | undefined =
      props.angle === undefined || typeof props.angle === "number"
        ? props.angle
        : (Math.atan2(
            props.angle.newtons * props.angle.share,
            context.body.massModel.mass * AutoMovieEngineGravity.STANDARD,
          ) *
            180) /
          Math.PI;
    // A direction with a shift alone travels the hips with the trunk upright.
    const travel: boolean =
      props.toward !== undefined &&
      angle === undefined &&
      props.shift !== undefined;
    if (!travel && (props.toward === undefined) !== (angle === undefined))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: props.toward === undefined ? "toward" : "angle",
        value: props.toward ?? angle,
        reason: "a stated lean needs both a direction and an angle",
        fix: "give toward and angle together, or neither with goals in within",
      });
    const goals: readonly IAutoMovieMotionHumanEffectorGoal[] =
      props.within ?? [];
    if (props.toward === undefined && goals.length === 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "toward",
        value: props.toward,
        reason: "the lean names no direction, no angle and no goal",
        fix: "give toward and angle, or the goals the lean keeps within reach",
      });
    if (angle !== undefined && !(angle > 0))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "angle",
        value: angle,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: null,
          unit: "degrees",
          open: "minimum",
        },
        reason: `a lean of ${angle} degrees is not positive`,
        fix: "give a positive angle and point toward where the lean goes",
      });
    const share: IAutoMovieMotionHumanTrunk.Share = props.share ?? "rhythm";
    // The spine's shares are read only when the spine takes part of the lean.
    const spine: readonly IAutoMovieMotionHumanDefault.INumbered[] =
      props.toward === undefined ||
      angle === undefined ||
      share === "hips" ||
      share === "ankles"
        ? []
        : [
            AutoMovieMotionHumanDefaults.number(context, {
              key: "trunk.share.lumbar",
            }),
            AutoMovieMotionHumanDefaults.number(context, {
              key: "trunk.share.thoracic",
            }),
            AutoMovieMotionHumanDefaults.number(context, {
              key: "trunk.share.cervical",
            }),
          ];
    const weights: IHumanTrunkPoseSpinal = {
      lumbar: spine[0]?.value ?? 0,
      thoracic: spine[1]?.value ?? 0,
      cervical: spine[2]?.value ?? 0,
    };
    const leans: readonly IAutoMovieMotionHumanTrunk.IWithinLean[] = goals.map(
      (
        goal: IAutoMovieMotionHumanEffectorGoal,
      ): IAutoMovieMotionHumanTrunk.IWithinLean => ({
        goal,
        start: influence.start,
        time: influence.start + influence.rise,
        holdEnd: influence.end - influence.fall,
        end: influence.end,
      }),
    );
    const limits: IAutoMovieMotionHumanLimits["joints"] =
      AutoMovieMotionHumanLimits.of(context).joints;
    return joinHumanParts([
      prepareHumanPart({
        tracks:
          props.toward === undefined || (angle === undefined && !travel)
            ? []
            : stated(context, {
                toward: props.toward,
                angle: angle ?? 0,
                share,
                shift: props.shift ?? 0,
                weights,
                influence,
                ankle:
                  share === "ankles"
                    ? {
                        left: limits.leftFoot?.flexion,
                        right: limits.rightFoot?.flexion,
                      }
                    : { left: undefined, right: undefined },
              }),
        defaults: spine.map(
          (read: IAutoMovieMotionHumanDefault.INumbered) => read.use,
        ),
        variations,
      }),
      within(context, { leans }),
    ]);
  }

  /**
   * Leans the trunk by the least forward hinge about the hip joints that keeps
   * every goal of an act within reach: the lean
   * `AutoMovieMotionHumanAuthoring.act` adds once over every part's `leans`.
   *
   * A law rarely calls it: `act` calls it with the goals every part listed. To
   * ask for such a lean, give the goals to `lean`'s `within`, or let the
   * reaching part list them. For a stated angle use `lean` with `toward`.
   *
   * A hand goal's hinge at a second of its hold is the least that brings its
   * hand within its margin of the arm's reach (`IAutoMovieMotionGoal.margin`: a
   * share of the arm's length, or the reach at the elbow's least flexion; the
   * defaults' `reach.margin` when absent). A head goal's (a peek past a wall's
   * end) is the least that carries the head point to the goal within its
   * position tolerance (the defaults' `contact.point` when absent): the point
   * moves on a circle about the hip axis and the neck is not used, since a head
   * contact led by the neck is `head`'s. Both are closed forms on the posture
   * so far at that second, so the lean follows the goal and straightens as it
   * comes nearer. Before `time` the goal's hinge is the one at `time`, and after
   * `readEnd` (`holdEnd` when absent) the one at `readEnd`: a hold whose base and goal
   * are fixed keeps its pose, so a goal read at `time` alone holds one lean. The
   * hinge at a key is the least angle in the intersection of all fully held
   * goals' ranges. Goals ramping in or out can increase that angle within the
   * shared range. Each goal's minimum-jerk weight goes from 0 at `start` to 1 at
   * `time`, holds until `holdEnd`, then falls to 0 at `end`. The hip joints
   * stay where they are, so the legs keep their goals.
   *
   * The shared range is prepared at each boundary and tracking key. The
   * goal that empties the range identifies its own refusal axis.
   *
   * The part is one `aim`-stage modifier on the root and the trunk, named
   * `trunk.within`, and lists no `leans` of its own; it reports the default
   * `reach.margin` when a hand goal states no margin and `contact.point` when a
   * head goal states no tolerance, and names no events. A part with no goals
   * has no modifier.
   *
   * @param context The occurrence's context.
   * @param props The goals, each over its window, in part order.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on
   *   `leans[i].goal.effector` for an effector other than a hand, a head point
   *   or a held prop (fix: name one of these goals, or state the lean with
   *   `toward` and `angle`); `reach` on `leans[i].goal.target` when no hinge
   *   within the hips' remaining flexion (and the hinges the earlier goals
   *   admit) reaches the goal, with `value` 0 and `feasible` the range up to
   *   the largest offset, metres along the goal's `approach` (the line from the
   *   carried shoulder or head point toward the goal when absent), at which the
   *   goal would be reached at that second: negative when it must come nearer
   *   (fix: move the goal by that offset, or step or kneel closer first).
   */
  export function within(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanTrunk.IWithin,
  ): IAutoMovieMotionHumanPreparedPart {
    if (props.leans.length === 0) return prepareHumanPart({});
    props.leans.forEach(
      (lean: IAutoMovieMotionHumanTrunk.IWithinLean, i: number): void => {
        const type: IAutoMovieMotionHumanEffector["type"] =
          lean.goal.effector.type;
        if (type !== "hand" && type !== "held" && !isTrunkPoint(type))
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: `leans[${i}].goal.effector`,
            value: type,
            feasible: {
              kind: "alternatives",
              values: ["hand", "head", "held", "back", "chest"],
            },
            reason: `a hinge cannot carry the ${type} effector onto a goal`,
            fix: "name a hand, held prop, head, chest or back",
          });
      },
    );
    const influence: IAutoMovieMotionInfluence = {
      start: Math.min(
        ...props.leans.map(
          (lean: IAutoMovieMotionHumanTrunk.IWithinLean): number => lean.start,
        ),
      ),
      end: Math.max(
        ...props.leans.map(
          (lean: IAutoMovieMotionHumanTrunk.IWithinLean): number => lean.end,
        ),
      ),
      // Each goal's own weight ramps its hinge, so the whole stays at one
      // and the output equals the posture before it at both ends.
      rise: 0,
      fall: 0,
      peak: 1,
    };
    // Each goal's reach is fixed with the plan: a hand's own margin, or the
    // defaults' least elbow flexion when it gives none; a head point's
    // tolerance, its own or the defaults' contact point.
    const least: IAutoMovieMotionHumanDefault.INumbered | undefined =
      props.leans.some(
        (lean: IAutoMovieMotionHumanTrunk.IWithinLean): boolean =>
          !isTrunkPoint(lean.goal.effector.type) && lean.goal.margin === undefined,
      )
        ? AutoMovieMotionHumanDefaults.number(context, { key: "reach.margin" })
        : undefined;
    const contact: IAutoMovieMotionHumanDefault.INumbered | undefined =
      props.leans.some(
        (lean: IAutoMovieMotionHumanTrunk.IWithinLean): boolean =>
          isTrunkPoint(lean.goal.effector.type) &&
          lean.goal.tolerance?.position === undefined,
      )
        ? AutoMovieMotionHumanDefaults.number(context, { key: "contact.point" })
        : undefined;
    const uses: IAutoMovieMotionHumanDefault.IUse[] = [
      ...(least === undefined ? [] : [least.use]),
      ...(contact === undefined ? [] : [contact.use]),
    ];
    const wrists: readonly IWrist[] = props.leans.map(
      (lean: IAutoMovieMotionHumanTrunk.IWithinLean): IWrist => {
        const effector: IAutoMovieMotionHumanEffector = lean.goal.effector;
        const reach: number =
          isTrunkPoint(effector.type)
            ? headTolerance(lean.goal, contact?.value ?? 0)
            : armReach(
                context,
                lean.goal.margin ?? { type: "bend", least: least?.value ?? 0 },
              );
        if (effector.type !== "held") return { lean, reach };
        const side: AutoMovieHumanSide =
          lean.side ??
          (context.entry.holds.left === effector.prop ? "left" : "right");
        return {
          lean,
          reach,
          held: {
            side,
            read: prepareHumanReachTrajectoryArm(context, {
              side,
              goal: { ...lean.goal, delay: 0 },
              shape: "relaxed",
              opening: lean.time,
              contact: lean.time,
              back: 0,
              uses,
              variations: [],
            }),
          },
        };
      },
    );
    const before: (t: number) => IAutoMovieMotionHumanPosture =
      prepareReadHumanStance(context);
    const hinges: readonly IHinge[] = wrists.map((goal: IWrist): IHinge =>
      prepareHinge(context, goal),
    );
    const shared: ReturnType<typeof prepareHumanTrunkPoseHingeRanges> =
      prepareHumanTrunkPoseHingeRanges(
        context.body,
        hinges.map((hinge: IHinge): AutoMovieHumanSide | null => hinge.arm),
        context.subject,
        (i: number): string => `leans[${i}].goal.target`,
        props.leans.some((lean): boolean => lean.goal.effector.type === "back")
          ? BACK_HINGE
          : 0,
      );
    const weights: readonly ((t: number) => number)[] = props.leans.map(
      prepareHeld,
    );
    const surfaceGoals: readonly number[] = props.leans.flatMap(
      (lean: IAutoMovieMotionHumanTrunk.IWithinLean, index: number): number[] =>
        lean.goal.effector.type === "back" || lean.goal.effector.type === "chest"
          ? [index]
          : [],
    );
    const headLimits: IAutoMovieMotionHumanLimits["joints"] | undefined =
      surfaceGoals.length === 0
        ? undefined
        : AutoMovieMotionHumanLimits.of(context).joints;
    // Every goal is read at its own keys, and between them where it moves; the
    // lean holds the hinge read at `time` while it rises and the one at
    // `readEnd` after it.
    const keys: readonly IInfluenceKeyTime[] = props.leans
      .flatMap((lean: IAutoMovieMotionHumanTrunk.IWithinLean): IInfluenceKeyTime[] =>
        influenceKeyTimes(
          {
            start: lean.start,
            end: lean.end,
            rise: lean.time - lean.start,
            fall: lean.end - readOf(lean),
            peak: 1,
          },
          readOf(lean) > lean.time,
        ).filter((key: IInfluenceKeyTime): boolean =>
          key.type === "pass" && key.time > lean.time && key.time < readOf(lean),
        ).concat(
          [lean.start, lean.time, readOf(lean), lean.holdEnd ?? lean.end, lean.end].map(
            (time: number): IInfluenceKeyTime => ({ type: "stop", time }),
          ),
        ),
      )
      .sort(
        (a: IInfluenceKeyTime, b: IInfluenceKeyTime): number =>
          a.time - b.time || Number(b.type === "stop") - Number(a.type === "stop"),
      )
      .filter(
        (
          key: IInfluenceKeyTime,
          i: number,
          all: readonly IInfluenceKeyTime[],
        ): boolean => i === 0 || key.time > all[i - 1]!.time,
      );
    const leaning: ReturnType<typeof prepareHumanTrunkPoseLean> =
      prepareHumanTrunkPoseLean(context.body);
    const fitted: readonly IHingeKey[] = keys.map(
      (key: IInfluenceKeyTime): IHingeKey => {
        const beneath: IAutoMovieMotionHumanPosture = before(key.time);
        const held: readonly (IHumanTrunkPoseWrist | undefined)[] = hinges.map(
          ({ lean, wrist }: IHinge): IHumanTrunkPoseWrist | undefined =>
            key.time >= lean.time && key.time <= (lean.holdEnd ?? lean.end)
              ? wrist(beneath, Math.min(key.time, readOf(lean)))
              : undefined,
        );
        const [low, high] = shared(beneath)(held).reduce((nearest, next) =>
          Math.abs(closestHinge(next)) < Math.abs(closestHinge(nearest))
            ? next
            : nearest,
        );
        return { key, beneath, held, low, high };
      },
    );
    const anchors: ReadonlyMap<number, number> = new Map(
      fitted.map(({ key, low, high }: IHingeKey): [number, number] => [
        key.time,
        closestHinge([low, high]),
      ]),
    );
    const changes: readonly IHumanChangeKey[] = fitted.map(
      ({ key, beneath, held, low, high }: IHingeKey): IHumanChangeKey => {
        let pitch: number = closestHinge([low, high]);
        for (const [i, lean] of props.leans.entries()) {
          if (held[i] !== undefined) continue;
          const weight: number = weights[i]!(key.time);
          if (weight === 0) continue;
          const anchor: number =
            key.time < lean.time ? lean.time : (lean.holdEnd ?? lean.end);
          const approach: number = weight * anchors.get(anchor)!;
          if (Math.abs(approach) > Math.abs(pitch)) pitch = approach;
        }
        const accepted: number = Math.min(high, Math.max(low, pitch));
        const changed: IAutoMovieMotionHumanPosture =
          accepted === 0 ? beneath : leaning(beneath, accepted);
        return {
          ...key,
          beneath,
          changed:
            headLimits !== undefined && accepted !== 0 &&
            surfaceGoals.some((i: number): boolean =>
              held[i] !== undefined || weights[i]!(key.time) > 0,
            )
              ? rightHead(changed, -accepted, headLimits)
              : changed,
        };
      },
    );
    // A neutral hinge leaves the base in charge of its leg tracks and plants.
    if (
      changes.every(
        ({ beneath, changed }: IHumanChangeKey): boolean => changed === beneath,
      )
    )
      return prepareHumanPart({ defaults: uses });
    return prepareHumanPart({
      tracks: prepareHumanChange(
        context,
        changes,
        influence.start,
        influence.end,
      ),
      defaults: uses,
    });
  }

  /**
   * Turns the trunk about the vertical by a yaw, or toward a target.
   *
   * Use it for a twist of the trunk over planted feet: a wind-up, a turn toward
   * a neighbour, the trunk's part of a throw. For a turn of the whole body on
   * its feet use a step; for a gaze that recruits the trunk as it needs, use
   * `AutoMovieMotionHumanLook.at`.
   *
   * The yaw is a twist shared by the lumbar and thoracic joints in the
   * defaults' `trunk.twist.lumbar` and `trunk.twist.thoracic` shares, each
   * within its range; where one reaches its range, the other takes the rest. A
   * target's yaw is the azimuth of its origin from the hips' facing, read on
   * the posture at the window's opening when `frozen` and at every second when
   * `live`. With `righting`, the neck and the head take the turn back within
   * their ranges, half each, so the head keeps facing where it did (the
   * head-righting reflex).
   *
   * The part adds joint tracks on the trunk, and on the neck and head with
   * `righting`. The base retains its foot motion and contacts. The part
   * reports the two twist shares it read and names no events.
   *
   * @param context The occurrence's context.
   * @param props The phases, the window, the yaw or target and the righting.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `by.degrees` or
   *   `by.target` when the lumbar and thoracic joints cannot take the yaw from
   *   the posture at the window's opening, with `feasible` the yaw they take on
   *   that side (fix: turn less, or turn the feet with a step first).
   */
  export function turn<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanTrunk.ITurn<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const influence: IAutoMovieMotionInfluence = props.phases.influence(props);
    const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
    const righting: boolean = props.righting ?? false;
    const postureAt: (t: number) => IAutoMovieMotionHumanPosture =
      prepareHumanBeneath(context);
    const opening: IAutoMovieMotionHumanPosture = postureAt(influence.start);
    const direction: IDirection = prepareDirection(
      context,
      props.by.type === "yaw" ? undefined : props.by,
      opening,
      influence.start,
    );
    // The turn's split between the lumbar and the thoracic spine.
    const lumbar: IAutoMovieMotionHumanDefault.INumbered =
      AutoMovieMotionHumanDefaults.number(context, {
        key: "trunk.twist.lumbar",
      });
    const thoracic: IAutoMovieMotionHumanDefault.INumbered =
      AutoMovieMotionHumanDefaults.number(context, {
        key: "trunk.twist.thoracic",
      });
    const weights: IHumanTrunkPoseSpinal = {
      lumbar: lumbar.value,
      thoracic: thoracic.value,
      cervical: 0,
    };
    const degrees: number | undefined =
      props.by.type === "yaw" ? props.by.degrees : undefined;
    const yaw: IDirection["azimuth"] =
      degrees === undefined ? direction.azimuth : (): number => degrees;
    const asked: number = yaw(opening, influence.start) * influence.peak;
    const room: number = prepareHumanTrunkPoseTwistRoom(body, weights)(
      opening,
      Math.sign(asked),
    );
    if (Math.abs(asked) > room)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: props.by.type === "yaw" ? "by.degrees" : "by.target",
        value: asked,
        feasible: {
          kind: "range",
          minimum: asked < 0 ? -room : 0,
          maximum: asked < 0 ? 0 : room,
          unit: "degrees",
        },
        reason: `the lumbar and thoracic joints turn ${room.toFixed(1)} degrees that way from where they stand, short of the ${Math.abs(asked).toFixed(1)} asked`,
        fix: "turn less, or turn the feet with a step first",
      });
    const twist: ReturnType<typeof prepareHumanTrunkPoseTwist> =
      prepareHumanTrunkPoseTwist(body, weights, righting);
    const weight: (t: number) => number =
      AutoMovieEngineMotionStack.prepareWeight(influence);
    const keys: readonly IHumanChangeKey[] = influenceKeyTimes(
      influence,
      direction.live,
    ).map((key: IInfluenceKeyTime): IHumanChangeKey => {
      const beneath: IAutoMovieMotionHumanPosture =
        key.time === influence.start ? opening : postureAt(key.time);
      return {
        ...key,
        beneath,
        changed: twist(beneath, yaw(beneath, key.time) * weight(key.time)),
      };
    });
    const bones: readonly AutoMovieHumanoidBone[] = righting
      ? ["spine", "chest", "neck", "head"]
      : ["spine", "chest"];
    return prepareHumanPart({
      tracks: bones.flatMap(
        (bone: AutoMovieHumanoidBone): IAutoMovieMotionHumanPreparedTrack[] =>
          prepareHumanJointChange(keys, bone, influence.start, influence.end),
      ),
      defaults: [lumbar.use, thoracic.use],
    });
  }

  /**
   * Lowers the hips into the knees, inclining the trunk forward over them by
   * the lumbopelvic rhythm.
   *
   * Use it for a squat, a crouch, the dip before a jump or a load taken into
   * the legs: give the depth as a knee flexion (`{ type: "knee", degrees }`,
   * about 100 for a parallel squat and 150 for a deep one, Escamilla 2001) so
   * one depth fits every body, or in metres when a height is what matters. For
   * a bow with straight legs use `bow`; for kneeling, sitting or lying use
   * `AutoMovieMotionHumanBase`.
   *
   * The legs are planted where the posture at the window's opening puts the
   * feet, so the knees bend under the sinking hips whatever the action before
   * left: a stance with leg goals, or legs held by joint angles alone. The
   * pelvis takes no more of the inclination than the planted legs' hip flexion
   * leaves it, and the spine takes the rest.
   *
   * A depth in metres lowers the hips by it and moves them `back`. A knee depth
   * (`IAutoMovieMotionHumanTrunkKnee`) tilts the shank by the crouching
   * ankle's dorsiflexion (the `crouch.ankle` default, 28 degrees, Hyodo et al.
   * 2017, within the ankle's range) plus the heel lift (`crouch.heel` with
   * `heels: "up"`) and the thigh by the rest of the knee flexion, places the
   * hip joints over the ankles from the leg's two lengths, and on the way down
   * lets the heel rise about the toes' joint once the ankle reaches its range;
   * its inclination stops where the lumbar and thoracic joints' reach ends once
   * the pelvis has no room. Its joints keep the measured order of a bodyweight
   * squat's descent (Zawadka et al. 2020, J Sports Sci Med 19:500): the pelvis
   * reaches its tilt at the `crouch.pelvisPeak` share of the rise (0.66) and
   * the ankle its dorsiflexion at `crouch.anklePeak` (0.88), each then holding,
   * while the knee, the hips and the spine take the whole rise. Every joint
   * returns over the one fall, since the ascent's order was not measured.
   *
   * The part is a primitive on the root, the trunk and the planted legs; a knee
   * depth reports the `crouch.*` defaults it read, and the part names no
   * events. A balance shift over the feet is
   * `AutoMovieMotionHumanBalance.keep`'s, added as its own part.
   *
   * @param context The occurrence's context.
   * @param props The phases, the window, the depth, the inclination, the hips'
   *   travel back and the planted legs.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter`: on `depth` or `pitch`
   *   when it is negative (fix: give 0 or more); on `depth.degrees` when a knee
   *   depth is not positive (fix: give the knee's flexion in positive degrees),
   *   or when its thigh leaves the hip's flexion range no room, with `feasible`
   *   the deepest knee flexion the heels allow (fix: crouch less deep, or raise
   *   the heels with `heels: "up"`); on `back` or `legs` given with a knee
   *   depth, which places the hips by the legs' geometry and plants both (fix:
   *   omit them, or give the depth in metres).
   */
  export function crouch<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanTrunk.ICrouch<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const { influence, variations } = led(
      context,
      props,
      props.phases.influence(props),
    );
    const knee: IAutoMovieMotionHumanTrunkKnee | undefined =
      typeof props.depth === "number" ? undefined : props.depth;
    for (const [axis, value] of [
      ["depth", typeof props.depth === "number" ? props.depth : 0],
      ["pitch", props.pitch],
    ] as const)
      if (!(value >= 0))
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis,
          value,
          feasible: {
            kind: "range",
            minimum: 0,
            maximum: null,
            unit: axis === "depth" ? "m" : "degrees",
          },
          reason: `a crouch's ${axis} of ${value} is negative`,
          fix: "give a depth and an inclination of 0 or more",
        });
    if (knee !== undefined) admitKnee(props, knee);
    const legs: readonly AutoMovieHumanSide[] = props.legs ?? ["left", "right"];
    // A knee depth's ankle, heel lift and joint timing are shared defaults,
    // read only for a knee depth.
    const lifted: IAutoMovieMotionHumanDefault.INumbered | undefined =
      knee?.heels === "up"
        ? AutoMovieMotionHumanDefaults.number(context, { key: "crouch.heel" })
        : undefined;
    const heel: number = lifted?.value ?? 0;
    const flexed: IAutoMovieMotionHumanDefault.INumbered | undefined =
      knee === undefined
        ? undefined
        : AutoMovieMotionHumanDefaults.number(context, { key: "crouch.ankle" });
    // The heel lift and the leg's angles of a knee depth, refused now: they
    // read the range table alone.
    const angles: IHumanTrunkPoseKneeAngles | undefined =
      knee === undefined || flexed === undefined
        ? undefined
        : prepareHumanTrunkPoseKneeAngles(
            flexed.value,
            "depth.degrees",
          )(knee.degrees, heel);
    const anklePeak: IAutoMovieMotionHumanDefault.INumbered | undefined =
      knee === undefined
        ? undefined
        : AutoMovieMotionHumanDefaults.number(context, {
            key: "crouch.anklePeak",
          });
    const pelvisPeak: IAutoMovieMotionHumanDefault.INumbered | undefined =
      knee === undefined
        ? undefined
        : AutoMovieMotionHumanDefaults.number(context, {
            key: "crouch.pelvisPeak",
          });
    const peaks: { ankle: number; pelvis: number } | undefined =
      anklePeak === undefined || pelvisPeak === undefined
        ? undefined
        : { ankle: anklePeak.value, pelvis: pelvisPeak.value };
    const pitch: number =
      knee === undefined
        ? props.pitch
        : Math.min(props.pitch, humanTrunkPoseKneeInclineReach());
    const stance: (t: number) => IAutoMovieMotionHumanPosture =
      prepareReadHumanStance(context);
    const standing: IAutoMovieMotionHumanPosture = stance(influence.start);
    const lowered: (
      posture: IAutoMovieMotionHumanPosture,
      t: number,
    ) => IAutoMovieMotionHumanPosture =
      angles === undefined || peaks === undefined
        ? prepareLowerBy(
            influence,
            prepareHumanTrunkPoseCrouch(
              {
                body: context.body,
                standing,
                depth: typeof props.depth === "number" ? props.depth : 0,
                pitch,
                back: props.back,
                legs,
              },
              null,
            ),
          )
        : prepareBendBy(
            influence,
            peaks,
            pitch,
            prepareHumanTrunkPoseKneeLegs({
              body: context.body,
              yaw: standing.yaw,
              heel,
              dorsiflexion: angles.dorsiflexion,
              shankTilt: angles.shankTilt,
              thighTilt: angles.thighTilt,
              standing,
            }),
          );
    // The ankle and the pelvis peak early in the descent, at keys of their own.
    const early: readonly IInfluenceKeyTime[] =
      peaks === undefined
        ? []
        : [peaks.ankle, peaks.pelvis].map(
            (peak: number): IInfluenceKeyTime => ({
              type: "pass",
              time: influence.start + influence.rise * peak,
            }),
          );
    return prepareHumanPart({
      tracks: prepareHumanChange(
        context,
        [...influenceKeyTimes(influence, false), ...early]
          .sort(
            (a: IInfluenceKeyTime, b: IInfluenceKeyTime): number =>
              a.time - b.time,
          )
          .filter(
            (
              key: IInfluenceKeyTime,
              i: number,
              keys: readonly IInfluenceKeyTime[],
            ): boolean => i === 0 || key.time > keys[i - 1]!.time,
          )
          .map((key: IInfluenceKeyTime): IHumanChangeKey => {
            const beneath: IAutoMovieMotionHumanPosture = stance(key.time);
            return { ...key, beneath, changed: lowered(beneath, key.time) };
          }),
        influence.start,
        influence.end,
      ).filter(
        (track: IAutoMovieMotionHumanPreparedTrack): boolean =>
          track.type !== "limb" ||
          legs.some((side) => track.limb === `${side}Leg`),
      ),
      // A metric crouch holds its fitted ankles on the entered ground.
      // Publish those plants for the span claimed by the crouch's leg tracks.
      contacts:
        knee === undefined &&
        context.carrier === undefined &&
        (context.beneath?.length ?? 0) === 0
          ? context.entry.supports.flatMap((support) =>
              support.kind === "plant" &&
              support.support.kind === "ground" &&
              legs.some(
                (side) =>
                  context.entry.feet[side].planted &&
                  support.part === `${side}Foot`,
              )
                ? [
                    {
                      ...support,
                      start: influence.start / props.phases.end,
                      end: influence.end / props.phases.end,
                    },
                  ]
                : [],
            )
          : [],
      defaults: [lifted, flexed, anklePeak, pelvisPeak].flatMap(
        (read: IAutoMovieMotionHumanDefault.INumbered | undefined) =>
          read === undefined ? [] : [read.use],
      ),
      variations,
    });
  }

  /**
   * Brings a head point to a goal with the spine and the neck: a kiss, a chin
   * on a partner's shoulder, the back of the head or a temple against a
   * partner.
   *
   * Use it when the head itself makes a contact. For a gaze with no contact use
   * `AutoMovieMotionHumanLook.at`; for a head roll use
   * `AutoMovieMotionHumanLook.tilt`.
   *
   * The head point is the goal's `IHead` effector (the forehead, the crown, the
   * mouth, the chin or the back of the head: the body's own surface region of
   * that name), carried onto the goal's frame, offset by the goal's `offset`.
   * A `live` goal (the default for a site on another entity) is read at the
   * contact keys. A `frozen` goal (the default for other frames) is read at
   * the opening. At preparation keys, the engine's FABRIK chain reach
   * (Aristidou and Lasenby 2011) fits the spine through the head within each
   * joint's range, starting from the posture beneath. Playback reads the
   * prepared tracks: zero weight at `start`, full weight at `time` through
   * `holdEnd` (`time` when absent), and zero at `end`. With `turn`, the
   * neck and the head first turn by it, half each, so the noses clear in a
   * cheek kiss and the head point still lands on the goal. For contact with
   * another head, the fit also keeps the two head colliders within the film's
   * skin allowance at each contact key. Where prescribing a tip rotation
   * cannot clear the contact, the joint-limited point-and-normal fit frees
   * rotation about the contact normal while keeping the point on its goal.
   * A remaining overlap is resolved against the displayed collider gap.
   * With `lean`, the
   * body above the hip joints first hinges forward by the hinge that carries
   * the head point nearest the goal (within the hip flexion the planted legs
   * leave; the legs keep their goals), and the spine and the neck close the
   * rest, as a person leans in to kiss; without it the hips and the legs stay
   * as they are. Every stage is weighed by the same weight. Skill and seed
   * change nothing here.
   *
   * The part is a primitive on the trunk and the head (and the root with
   * `lean`); it reports the default `contact.point` it judges the reach by and
   * names no events.
   *
   * @example
   *   // Lean in and kiss a partner's right cheek, the head turned to the right.
   *   AutoMovieMotionHumanTrunk.head(context, {
   *     phases,
   *     start: "start",
   *     time: "contact",
   *     holdEnd: "release",
   *     end: "end",
   *     goal: {
   *       effector: { type: "head", point: "mouth" },
   *       target: { type: "site", entity: "partner", site: "cheekRight" },
   *     },
   *     lean: true,
   *     turn: -30,
   *   });
   *
   * @param context The occurrence's context.
   * @param props The phases, the head goal and its instants.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `goal.effector` for an
   *   effector other than a head point (fix: bring a hand with
   *   `AutoMovieMotionHumanReach.arm`, or name a head point); `parameter`, as
   *   the phases' influence refuses its window, when `time` comes before `start`
   *   or `end` before `holdEnd` (fix: order the instants start, time, holdEnd, end);
   *   `reach` on `goal.target` when, at `time` or at `holdEnd`, no pose of the
   *   spine and the neck within their ranges brings the head point within the
   *   `contact.point` default of the goal, with `value` the miss in metres
   *   (fix: bring the target nearer the head, or step or lean closer first).
   * When both feet support the posture, `recourse` tries the requested heel
   * rise or knee lowering in order, fitting only at the prepared keys.
   */
  export function head<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanTrunk.IHead<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const effector: IAutoMovieMotionHumanEffectorGoal["effector"] =
      props.goal.effector;
    if (effector.type !== "head")
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "goal.effector",
        value: effector.type,
        feasible: { kind: "alternatives", values: ["head"] },
        reason: `the spine and the neck carry a head point, not a ${effector.type}`,
        fix: "name a head point, or bring a hand with AutoMovieMotionHumanReach.arm",
      });
    const start: number = props.phases.time(props.time);
    const end: number = props.phases.time(props.holdEnd ?? props.time);
    const influence: IAutoMovieMotionInfluence = props.phases.influence({
      start: props.start,
      end: props.end,
      rise: start - props.phases.time(props.start),
      fall: props.phases.time(props.end) - end,
    });
    const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
    const headContact: NonNullable<IAutoMovieMotionHumanEffectorHead["point"]> =
      effector.point ?? "forehead";
    const region: IAutoMovieHumanoidSurfaces.IFrame =
      body.surfaces.regions[headRegion(headContact)];
    const chain: IHumanChainPrepared = prepareHumanChain(
      body,
      humanChainBetween(body, "spine", region.bone) ?? [region.bone],
    );
    const tolerance: IAutoMovieMotionHumanDefault.INumbered =
      AutoMovieMotionHumanDefaults.number(context, { key: "contact.point" });
    const goal: IAutoMovieMotionHumanEffectorGoal = props.goal;
    const target: IAutoMovieMotionFrameTarget = goal.target;
    const live: boolean =
      goal.track === "live" ||
      (goal.track === undefined &&
        (target.type === "root" ||
          target.type === "site" ||
          target.type === "link" ||
          target.type === "segment") &&
        target.entity !== undefined &&
        target.entity !== context.subject);
    const clearance = prepareTrunkHeadClearance(context, region, target);
    function prepareTargetFrame(): (t: number) => IAutoMovieRigidTransform {
      const frame: (t: number) => IAutoMovieRigidTransform =
        prepareHumanFrame(context, target)().at;
      const delayed: (t: number) => IAutoMovieRigidTransform =
        goal.delay === undefined
          ? frame
          : prepareHumanFrame(context, target, goal.delay)().at;
      return (t: number): IAutoMovieRigidTransform =>
        t < start ? delayed(t) : frame(t);
    }
    const readTarget: (
      t: number,
      shown?: IAutoMovieResolvedBones,
    ) => IAutoMovieRigidTransform =
      clearance === undefined
        ? prepareTargetFrame()
        : (t, shown): IAutoMovieRigidTransform =>
            clearance.frame(
              shown ??
                clearance.read(
                  context.offset + t - (t < start ? (goal.delay ?? 0) : 0),
                ),
            );
    const offset: IAutoMovieVector3 | undefined = goal.offset?.position;
    function targetAt(
      t: number,
      shown?: IAutoMovieResolvedBones,
    ): IAutoMovieRigidTransform {
      const read: IAutoMovieRigidTransform = readTarget(t, shown);
      return offset === undefined
        ? read
        : {
            rotation: read.rotation,
            position: AutoMovieEngineVector3.add(
              read.position,
              AutoMovieEngineQuaternion.rotateVector(read.rotation, offset),
            ),
          };
    }
    const frozen: IAutoMovieRigidTransform | undefined = live
      ? undefined
      : targetAt(influence.start);
    // The head's turn, shared by the neck and the head, held inside the solve.
    const turn: IAutoMovieMotionHumanJoints.Angles | undefined =
      props.turn === undefined || props.turn === 0
        ? undefined
        : prepareHumanHeadShare(2)(props.turn);
    const headPoint: (
      posture: IAutoMovieMotionHumanPosture,
    ) => IAutoMovieVector3 = prepareHeadPoint(context, headContact);
    const leans: boolean = props.lean === true;
    const nearest: ReturnType<typeof prepareHumanTrunkPoseHingeNearest> =
      prepareHumanTrunkPoseHingeNearest(body);
    const leaning: ReturnType<typeof prepareHumanTrunkPoseLean> =
      prepareHumanTrunkPoseLean(body);
    const place: ReturnType<typeof prepareHumanChainPlace> =
      prepareHumanChainPlace(body, chain);
    // The posture the chain starts from at a weight: turned, then hinged at
    // the hips by the weight of the hinge that carries the head point nearest
    // the goal.
    function staged(
      posture: IAutoMovieMotionHumanPosture,
      goalPoint: IAutoMovieVector3,
      weight: number,
    ): IAutoMovieMotionHumanPosture {
      const out: IAutoMovieMotionHumanPosture =
        turn === undefined
          ? posture
          : {
              ...posture,
              joints: {
                ...posture.joints,
                neck: added(posture.joints.neck, turn.neck!, weight),
                head: added(posture.joints.head, turn.head!, weight),
              },
            };
      if (!leans) return out;
      const hinge: number = nearest(out, headPoint(out), goalPoint);
      return hinge === 0 ? out : leaning(out, hinge * weight);
    }
    const reach: ReturnType<typeof AutoMovieEngineMotionChain.prepareReach> =
      AutoMovieEngineMotionChain.prepareReach({
        chain: chain.links,
        point: region.point,
        solver: HEAD_KEY,
      });
    function fit(goal: AutoMovieEngineMotionChain.IReachGoal): IAutoMovieMotionChain.IReachResult {
      context.work?.({
        kind: "solve",
        operation: "AutoMovieEngineMotionChain.reach",
        command: "AutoMovieMotionHumanTrunk.head",
      });
      return reach(goal);
    }
    function solve(
      posture: IAutoMovieMotionHumanPosture,
      goalPoint: IAutoMovieVector3,
      weight: number,
    ): ISolvedHead {
      const opened: IAutoMovieMotionHumanPosture = staged(
        posture,
        goalPoint,
        weight,
      );
      const placed: IHumanChainPlaced = place(opened);
      return {
        opened,
        placed,
        result: fit({
          base: placed.base,
          parent: placed.parent,
          target: goalPoint,
        }),
      };
    }
    const stance: (t: number) => IAutoMovieMotionHumanPosture =
      prepareReadHumanStance(context);
    const recourse = props.recourse?.length
      ? prepareTrunkHeadRecourse(body, props.recourse, tolerance.value)
      : undefined;
    const write: ReturnType<typeof prepareHumanChainWrite> =
      prepareHumanChainWrite(body, chain);
    let face:
      | ReturnType<typeof AutoMovieEngineKinematics.prepareFitDigitToTarget>
      | undefined;
    let authored: ReturnType<typeof prepareAuthoredHumanTrunkPose> | undefined;
    function display(solved: ISolvedHead, weight: number): IAutoMovieMotionHumanPosture {
      return write(
        solved.opened,
        solved.placed,
        weight === 1
          ? solved.result.rotations
          : solved.result.rotations.map(
              (rotation: IAutoMovieQuaternion, i: number): IAutoMovieQuaternion =>
                AutoMovieEngineQuaternion.prepareSlerp(
                  solved.placed.base[i]!,
                  rotation,
                )(weight),
            ),
      );
    }
    const weighted: (t: number) => number =
      AutoMovieEngineMotionStack.prepareWeight(influence);
    const hang: ReturnType<typeof prepareTrunkHeadHangingArms> | undefined =
      leans && clearance !== undefined
        ? prepareTrunkHeadHangingArms(context)
        : undefined;
    const keys: readonly IInfluenceKeyTime[] = [
      { type: "stop" as const, time: influence.start },
      { type: "stop" as const, time: start },
      ...influenceKeyTimes(influence, live).filter(
        (key: IInfluenceKeyTime): boolean =>
          key.type === "pass" && key.time > start && key.time < end,
      ),
      { type: "stop" as const, time: end },
      { type: "stop" as const, time: influence.end },
    ].filter((key, i, all) => i === 0 || key.time > all[i - 1]!.time);
    return prepareHumanPart({
      tracks: prepareHumanChange(
        context,
        keys.map(
          (key: IInfluenceKeyTime): IHumanChangeKey => {
            const beneath: IAutoMovieMotionHumanPosture = stance(key.time);
            const weight: number = weighted(key.time);
            const contact: boolean = key.time === start || key.time === end;
            if (weight === 0 && !contact)
              return { ...key, beneath, changed: beneath };
            // Only the live goal on the actual contact clock can share this
            // head sample with clearance. A frozen goal keeps its own time.
            const shown: IAutoMovieResolvedBones | undefined =
              live && key.time >= start
                ? clearance?.read(context.offset + key.time)
                : undefined;
            const goalFrame: IAutoMovieRigidTransform =
              frozen ?? targetAt(key.time, shown);
            function from(posture: IAutoMovieMotionHumanPosture): ISolvedHead {
              return solve(posture, goalFrame.position, contact ? 1 : weight);
            }
            const first: ISolvedHead = from(beneath);
            const solved: ISolvedHead =
              recourse === undefined || first.result.residual <= tolerance.value
                ? first
                : recourse(beneath, first, from, (fitted): number => fitted.result.residual);
            const miss: number = solved.result.residual;
            if (contact && miss > tolerance.value)
              throw new AutoMovieMotionHumanRefusal({
                kind: "reach",
                axis: "goal.target",
                value: miss,
                reason: `at ${key.time.toFixed(3)} s the spine and the neck bring the head point no nearer than ${(miss * 1000).toFixed(1)} mm of the goal`,
                fix: "bring the target nearer the head, or step or lean closer first",
              });
            if (weight === 0) return { ...key, beneath, changed: beneath };
            const changed: IAutoMovieMotionHumanPosture = display(solved, weight);
            if (clearance === undefined || key.time < start || key.time > end)
              return { ...key, beneath, changed };
            const compare = clearance.compare(
              shown ?? clearance.read(context.offset + key.time),
            );
            const { gap } = compare;
            const minimum: number = -AutoMovieEngineFilmTolerance.SELF;
            const distance: number = gap(changed);
            if (distance >= 0) return { ...key, beneath, changed };
            let nearest: IAutoMovieMotionHumanPosture = changed;

            // FABRIK with a prescribed tip attitude (Aristidou and Lasenby,
            // 2011, Fig. 11). Keep the staged turn if it clears. If needed,
            // turn by the shortest arc so the two surface normals oppose.
            const tip: IAutoMovieQuaternion = solved.placed.frames.at(-1)!.rotation;
            const outward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
              goalFrame.rotation,
              { x: 0, y: -1, z: 0 },
            );
            const aligned: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
              AutoMovieEngineMath.rotationBetween(
                AutoMovieEngineQuaternion.rotateVector(tip, region.normal),
                outward,
              ),
              tip,
            );
            let best: number = distance;
            for (const rotation of [tip, aligned]) {
              const result: IAutoMovieMotionChain.IReachResult = fit({
                base: solved.placed.base,
                parent: solved.placed.parent,
                target: goalFrame.position,
                rotation,
              });
              if (result.residual > tolerance.value) continue;
              const candidate: IAutoMovieMotionHumanPosture = display({ ...solved, result }, weight);
              const separation: number = gap(candidate);
              if (separation >= 0) return { ...key, beneath, changed: candidate };
              if (separation > best) {
                best = separation;
                nearest = candidate;
              }
            }
            // Full tip rotation can overconstrain the reach. Fit the contact
            // point first, then oppose its normal using the same prioritized
            // descent that fits a digit's point and facing (Chiaverini 1997).
            face ??= AutoMovieEngineKinematics.prepareFitDigitToTarget({
              skeleton: body.skeleton,
              topology: body.topology,
              rig: body.poseResolution,
              bones: chain.bones,
              effector: region,
              jointAxes: AutoMovieEngineHumanoidJointAxes,
              restFrames: AutoMovieEngineHumanoidRestFrame,
            });
            authored ??= prepareAuthoredHumanTrunkPose(body);
            context.work?.({
              kind: "solve",
              operation: "AutoMovieEngineKinematics.prepareFitDigitToTarget",
              command: "AutoMovieMotionHumanTrunk.head",
            });
            const facing: IAutoMovieFitDigitToTarget.IResult = face(
              authored(changed, changed.joints),
              goalFrame.position,
              outward,
            );
            if (facing.residual <= tolerance.value) {
              const joints: IAutoMovieMotionHumanPosture["joints"] = { ...changed.joints };
              facing.joints.forEach((joint: IAutoMovieJointPose): void => {
                joints[joint.bone] = [
                  joint.flexion ?? 0,
                  joint.abduction ?? 0,
                  joint.twist ?? 0,
                ];
              });
              const candidate: IAutoMovieMotionHumanPosture = { ...changed, joints };
              const separation: number = gap(candidate);
              if (separation >= 0) return { ...key, beneath, changed: candidate };
              if (separation > best) {
                best = separation;
                nearest = candidate;
              }
            }
            context.work?.({
              kind: "solve",
              operation: "AutoMovieEngineKinematics.prepareFitDigitDescent",
              command: "AutoMovieMotionHumanTrunk.head",
            });
            const separated: IAutoMovieMotionHumanPosture = compare.fit(
              nearest,
              chain.bones,
              goalFrame.position,
              0,
              tolerance.value,
            );
            const missAfterClearance: number = AutoMovieEngineVector3.distance(
              headPoint(separated),
              goalFrame.position,
            );
            if (missAfterClearance <= tolerance.value) {
              const separation: number = gap(separated);
              if (separation >= minimum) return { ...key, beneath, changed: separated };
              if (separation > best) {
                best = separation;
                nearest = separated;
              }
            }
            if (best >= minimum) return { ...key, beneath, changed: nearest };
            throw new AutoMovieMotionHumanRefusal({
              kind: "reach",
              axis: "goal.target",
              value: -best,
              feasible: { kind: "range", minimum: 0, maximum: -minimum, unit: "m" },
              reason: `at ${key.time.toFixed(3)} s the head colliders still overlap by ${(-1000 * best).toFixed(1)} mm while holding the head site`,
              fix: "place the performers farther apart or use a head site facing the approach",
            });
          },
        ).map((key: IHumanChangeKey): IHumanChangeKey =>
          hang === undefined ? key : { ...key, changed: hang(key.beneath, key.changed) },
        ),
        influence.start,
        influence.end,
      ),
      defaults: [tolerance.use],
    });
  }

  /**
   * Bows from the hips: the body above the hip joints pitches forward about
   * them, the hips move `back`, the legs keep their goals, and the head stays
   * on the trunk's line.
   *
   * Use it for a bow, a forward hinge with straight knees, or a lean over a
   * table at the hips. For a lean shared with the spine use `lean`; for a bend
   * into the knees use `crouch`. A look during the bow is
   * `AutoMovieMotionHumanLook.at`'s. Use `prepares` for a bow that begins
   * before a movement. Proficiency sets the anticipatory lead within the act,
   * while the stated pitch, peak time and end stay fixed. The seed does not
   * change the lead.
   *
   * The part is a primitive on the root and the trunk. It reports the lead when
   * `prepares` is set, reads no defaults and names no events.
   *
   * @param context The occurrence's context.
   * @param props The phases, the window, the pitch, the hips' travel back and
   *   the movement's opening instant when the bow leads another movement.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `angle` when it is not
   *   positive (fix: give a positive pitch), or when it passes the hip flexion
   *   the planted legs leave at the bow's opening, including any lead, with
   *   `feasible` that flexion (fix: bow less, or stand the feet nearer under
   *   the hips).
   */
  export function bow<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanTrunk.IBow<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const { influence, variations } = led(
      context,
      props,
      props.phases.influence(props),
    );
    const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
    if (!(props.angle > 0))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "angle",
        value: props.angle,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: null,
          unit: "degrees",
          open: "minimum",
        },
        reason: `a bow of ${props.angle} degrees is not positive`,
        fix: "give a positive pitch",
      });
    const back: number = props.back ?? 0;
    const stance: (t: number) => IAutoMovieMotionHumanPosture =
      prepareReadHumanStance(context);
    const opening: IAutoMovieMotionHumanPosture = stance(influence.start);
    const room: number = prepareHumanTrunkPosePelvisRoom(body)(opening);
    if (props.angle * influence.peak > room)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "angle",
        value: props.angle,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: room / influence.peak,
          unit: "degrees",
          open: "minimum",
        },
        reason: `the planted legs leave the hips ${room.toFixed(1)} degrees of flexion, short of the ${(props.angle * influence.peak).toFixed(1)} asked`,
        fix: "bow less, or stand the feet nearer under the hips",
      });
    const tip: ReturnType<typeof prepareHumanTrunkPoseTip> =
      prepareHumanTrunkPoseTip(body);
    const weighted: (t: number) => number =
      AutoMovieEngineMotionStack.prepareWeight(influence);
    return prepareHumanPart({
      tracks: prepareHumanChange(
        context,
        influenceKeyTimes(influence, false).map(
          (key: IInfluenceKeyTime): IHumanChangeKey => {
            const beneath: IAutoMovieMotionHumanPosture = stance(key.time);
            const weight: number = weighted(key.time);
            return {
              ...key,
              beneath,
              changed: tip(beneath, props.angle * weight, back * weight),
            };
          },
        ),
        influence.start,
        influence.end,
      ),
      variations,
    });
  }

  /**
   * Moves the hips back along the facing under a limb held out ahead (a kick's
   * leg, a load at arm's length) and forward again as it returns, by the least
   * shift that puts the centre of mass of the posture at `time` over the feet
   * where they bear.
   *
   * Use it when a limb held out ahead would tip a standing body: a kick, a load
   * at arm's length, a long reach. For a lean the law states use `lean`; for a
   * general centre-of-mass hold over the feet use
   * `AutoMovieMotionHumanBalance.keep`. Skill reaches it only through
   * `prepares`, the anticipatory lead before the limb moves.
   *
   * The shift is solved once on the posture beneath at `time`, including a
   * limb held out by another part. The influence weighs the additive root
   * shift, and the supporting legs close again on the stance's ankles. A
   * shift within film refinement leaves the stance alone. It reports no
   * defaults and names no events.
   *
   * @param context The occurrence's context.
   * @param props The phases, the window and the instant of fullest extension.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `base` on `balance` when no place of
   *   the hips the search reaches brings the centre of mass inside the feet
   *   (fix: pitch the trunk less, hold the limbs nearer, or give the body a
   *   support or a step).
   */
  export function counterbalance<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanTrunk.ICounterbalance<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const { influence, variations } = led(
      context,
      props,
      props.phases.influence(props),
    );
    const time: number = props.phases.time(props.time);
    const stance: (t: number) => IAutoMovieMotionHumanPosture =
      prepareReadHumanStance(context);
    const back: number = prepareHumanTrunkPoseBalanced(context.body)(
      stance(time),
    );
    if (
      Math.abs(back * influence.peak) <= AutoMovieEngineFilmTolerance.REFINEMENT
    )
      return prepareHumanPart({ variations });
    const weighted: (t: number) => number =
      AutoMovieEngineMotionStack.prepareWeight(influence);
    return prepareHumanPart({
      tracks: prepareHumanChange(
        context,
        influenceKeyTimes(influence, false).map(
          (key: IInfluenceKeyTime): IHumanChangeKey => {
            const beneath: IAutoMovieMotionHumanPosture = stance(key.time);
            return {
              ...key,
              beneath,
              changed: placeHumanRoot(beneath, {
                point: {
                  x: 0,
                  y: 0,
                  z: -back * weighted(key.time),
                },
                yaw: 0,
              }),
            };
          },
        ),
        influence.start,
        influence.end,
      ),
      variations,
    });
  }
}

/*
 * The surface region each head point names.
 */
function headRegion(
  point: NonNullable<IAutoMovieMotionHumanEffectorHead["point"]>,
): AutoMovieHumanoidRegion {
  return point === "back" ? "headBack" : point;
}

/*
 * The head's chain reach at a key: FABRIK, which spreads the bend along a
 * spine, until the head point lies within the film's refinement of its goal
 * (`AutoMovieEngineFilmTolerance.REFINEMENT`, a millimetre).
 */
const HEAD_KEY: IAutoMovieMotionChainFabrik = {
  type: "fabrik",
  iterations: AutoMovieEngineMotionChain.AIM_ITERATIONS,
  tolerance: AutoMovieEngineFilmTolerance.REFINEMENT,
};

/*
 * A head goal solved on a posture: the chain as placed, and the reach.
 */
interface ISolvedHead {
  opened: IAutoMovieMotionHumanPosture;
  placed: IHumanChainPlaced;
  result: IAutoMovieMotionChain.IReachResult;
}

/*
 * A stated lean's resolved inputs.
 */
interface IStated {
  toward: IAutoMovieMotionHumanTrunk.IToward;
  angle: number;
  share: IAutoMovieMotionHumanTrunk.Share;
  shift: number;
  weights: IHumanTrunkPoseSpinal;
  influence: IAutoMovieMotionInfluence;

  /* Each ankle's flexion range, which bounds a tip about the ankles. */
  ankle: Readonly<
    Record<AutoMovieHumanSide, IAutoMovieMotionHumanLimits.IRange | undefined>
  >;
}

/*
 * A direction over a window, as data.
 */
interface IDirection {
  /* Whether the target is read at every key. */
  live: boolean;

  /*
   * The azimuth of the direction on a posture at a second, degrees about +Y
   * from the posture's facing, positive toward the performer's left.
   */
  azimuth: (posture: IAutoMovieMotionHumanPosture, t: number) => number;
}

/* A joint's angles with a weight of a turn added. */
function added(
  was: readonly [number, number, number] | undefined,
  more: readonly [number, number, number],
  weight: number,
): readonly [number, number, number] {
  const [flexion, abduction, twist]: readonly [number, number, number] =
    was ?? [0, 0, 0];
  return [
    flexion + more[0] * weight,
    abduction + more[1] * weight,
    twist + more[2] * weight,
  ];
}

/*
 * A crouch by a depth: a posture lowered to its weight at a second.
 */
function prepareLowerBy(
  influence: IAutoMovieMotionInfluence,
  fit: IHumanTrunkPoseCrouchFit,
): (
  posture: IAutoMovieMotionHumanPosture,
  t: number,
) => IAutoMovieMotionHumanPosture {
  const crouched: ReturnType<typeof prepareHumanTrunkPoseCrouched> =
    prepareHumanTrunkPoseCrouched(fit);
  const weight: (t: number) => number =
    AutoMovieEngineMotionStack.prepareWeight(influence);
  return (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ): IAutoMovieMotionHumanPosture => crouched(posture, weight(t));
}

/*
 * A crouch by a knee's flexion: the ankle and the pelvis each reach their peak
 * early in the descent and hold it, and the knee, the hips and the spine take
 * the whole of it. The ascent was not measured, so every joint returns on the
 * one fall.
 */
function prepareBendBy(
  influence: IAutoMovieMotionInfluence,
  peaks: { ankle: number; pelvis: number },
  pitch: number,
  atShare: HumanTrunkPoseKneeAtShare,
): (
  posture: IAutoMovieMotionHumanPosture,
  t: number,
) => IAutoMovieMotionHumanPosture {
  const ankle: IAutoMovieMotionInfluence = {
    ...influence,
    rise: influence.rise * peaks.ankle,
  };
  const pelvis: IAutoMovieMotionInfluence = {
    ...influence,
    rise: influence.rise * peaks.pelvis,
  };
  const kneeWeight: (t: number) => number =
    AutoMovieEngineMotionStack.prepareWeight(influence);
  const ankleWeight: (t: number) => number =
    AutoMovieEngineMotionStack.prepareWeight(ankle);
  const pelvisWeight: (t: number) => number =
    AutoMovieEngineMotionStack.prepareWeight(pelvis);
  return (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ): IAutoMovieMotionHumanPosture =>
    atShare(posture, {
      knee: kneeWeight(t),
      ankle: ankleWeight(t),
      pelvis: pelvisWeight(t),
    })(pitch);
}

/*
 * Refuse a knee depth's own domain: a knee flexion that is not positive, and
 * the travel back or the planted legs that only a depth in metres reads.
 */
function admitKnee(
  props: IAutoMovieMotionHumanTrunk.ICrouch<string>,
  knee: IAutoMovieMotionHumanTrunkKnee,
): void {
  if (!(knee.degrees > 0))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "depth.degrees",
      value: knee.degrees,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: null,
        unit: "degrees",
        open: "minimum",
      },
      reason: `a knee flexion of ${knee.degrees} degrees is not positive`,
      fix: "give the knee's flexion at the lowest pose in positive degrees",
    });
  if (props.back !== undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "back",
      value: props.back,
      reason:
        "a knee depth places the hips over the ankles by the legs' own geometry",
      fix: "omit back, or give the depth in metres",
    });
  if (props.legs !== undefined && props.legs.length !== 2)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "legs",
      value: props.legs,
      reason: "a knee depth bends both legs together",
      fix: "omit legs, or give the depth in metres",
    });
}
/*
 * The influence of a command that prepares a later movement, opened earlier by
 * the performer's anticipatory postural lead (`AutoMovieMotionHumanVariation.
 * anticipation`, longer for an elite): the rise opens at the served
 * movement's opening less the lead, never before the act's start nor after
 * the influence's own opening, and still reaches full weight where it did, so
 * the lead lengthens the ramp. Without `prepares` the influence is as given
 * and nothing is read.
 */
function led(
  context: IAutoMovieMotionHumanActionContext,
  props: {
    phases: { time(instant: string): number };
    prepares?: string;
  },
  influence: IAutoMovieMotionInfluence,
): {
  influence: IAutoMovieMotionInfluence;
  variations: readonly IAutoMovieMotionHumanVariation.IUse[];
} {
  if (props.prepares === undefined) return { influence, variations: [] };
  const lead: IAutoMovieMotionHumanVariation.IAnticipated =
    AutoMovieMotionHumanVariation.anticipation(context, {});
  const opens: number = Math.max(
    0,
    Math.min(influence.start, props.phases.time(props.prepares) - lead.posture),
  );
  return {
    influence: {
      ...influence,
      start: opens,
      rise: influence.start + influence.rise - opens,
    },
    // The posture lead's reading, which `anticipation` lists before the gaze's.
    variations: lead.uses.slice(0, 1),
  };
}

/*
 * A stated lean's primitive: the direction and angle shared as the share says,
 * then the hips' travel and the root lowered onto the planted legs.
 */
function stated(
  context: IAutoMovieMotionHumanActionContext,
  props: IStated,
): IAutoMovieMotionHumanPreparedTrack[] {
  const influence: IAutoMovieMotionInfluence = props.influence;
  const stance: (t: number) => IAutoMovieMotionHumanPosture =
    prepareReadHumanStance(context);
  const opening: IAutoMovieMotionHumanPosture = stance(influence.start);
  const direction: IDirection = prepareDirection(
    context,
    props.toward.type === "target" ? props.toward : undefined,
    opening,
    influence.start,
    props.toward.type === "heading" ? props.toward.azimuth : 0,
  );
  admit(
    context.body,
    opening,
    props,
    direction.azimuth(opening, influence.start),
  );
  // A tip about the ankles turns about the feet where the posture at the
  // window's opening plants them, so a lean after a step tips about the feet
  // that step left.
  const leaned: (
    posture: IAutoMovieMotionHumanPosture,
    azimuth: number,
    weight: number,
  ) => IAutoMovieMotionHumanPosture = prepareLeaned(
    context,
    props,
    prepareAnkles(context)(opening),
  );
  const weight: (t: number) => number =
    AutoMovieEngineMotionStack.prepareWeight(influence);
  return prepareHumanChange(
    context,
    influenceKeyTimes(influence, direction.live).map(
      (key: IInfluenceKeyTime): IHumanChangeKey => {
        const beneath: IAutoMovieMotionHumanPosture = stance(key.time);
        return {
          ...key,
          beneath,
          changed: leaned(
            beneath,
            (direction.azimuth(beneath, key.time) * Math.PI) / 180,
            weight(key.time),
          ),
        };
      },
    ),
    influence.start,
    influence.end,
  );
}

/*
 * A posture leaned by a weight of a stated lean along an azimuth, radians.
 */
function prepareLeaned(
  context: IAutoMovieMotionHumanActionContext,
  props: IStated,
  pivot: IAutoMovieVector3,
): (
  posture: IAutoMovieMotionHumanPosture,
  azimuth: number,
  weight: number,
) => IAutoMovieMotionHumanPosture {
  const { angle, shift } = props;
  const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
  const tips: boolean = props.share === "ankles";
  const about: ReturnType<typeof prepareHumanTrunkPoseAbout> =
    prepareHumanTrunkPoseAbout();
  const settle: ReturnType<typeof prepareHumanTrunkPoseSettle> =
    prepareHumanTrunkPoseSettle(body);
  const shared: (
    posture: IAutoMovieMotionHumanPosture,
    forward: number,
    side: number,
  ) => IAutoMovieMotionHumanPosture = prepareShared(body, props);
  return (
    posture: IAutoMovieMotionHumanPosture,
    azimuth: number,
    weight: number,
  ): IAutoMovieMotionHumanPosture => {
    if (weight === 0) return posture;
    const forward: number = angle * weight * Math.cos(azimuth);
    const side: number = angle * weight * Math.sin(azimuth);
    const travel: number = shift * weight;
    return tips
      ? about(posture, pivot, { pitch: forward, roll: -side })
      : settle(
          shared(posture, forward, side),
          {
            x: travel * Math.sin(azimuth),
            y: 0,
            z: travel * Math.cos(azimuth),
          },
          undefined,
        );
  };
}

/*
 * The planted ankles' midpoint on a posture, world metres: each leg's goal,
 * which places its ankle, or the entry's plant for a leg the posture leaves
 * to the base.
 */
function prepareAnkles(
  context: IAutoMovieMotionHumanActionContext,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 {
  const left: IAutoMovieVector3 = context.entry.feet.left.ankle;
  const right: IAutoMovieVector3 = context.entry.feet.right.ankle;
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 =>
    AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.add(
        posture.limbs.leftLeg?.point ?? left,
        posture.limbs.rightLeg?.point ?? right,
      ),
      0.5,
    );
}

/*
 * A forward and a side lean shared as the share says. A side lean positive
 * toward the performer's left rolls the pelvis to the left, a negative roll.
 * Under the rhythm the pelvis takes its share of a forward lean up to its
 * room and the spine takes the rest in the spine's shares, each joint within
 * its range; any other direction is the pelvis's alone.
 */
function prepareShared(
  body: IAutoMovieMotionHumanActionContext["body"],
  props: IStated,
): (
  posture: IAutoMovieMotionHumanPosture,
  forward: number,
  side: number,
) => IAutoMovieMotionHumanPosture {
  const { weights } = props;
  const pivot: ReturnType<typeof prepareHumanTrunkPosePivot> =
    prepareHumanTrunkPosePivot(body);
  const bend: ReturnType<typeof prepareHumanTrunkPoseBend> =
    prepareHumanTrunkPoseBend(body, weights);
  if (props.share === "hips")
    return (
      posture: IAutoMovieMotionHumanPosture,
      forward: number,
      side: number,
    ): IAutoMovieMotionHumanPosture =>
      pivot(posture, { pitch: forward, roll: -side });
  if (props.share === "spine")
    return (
      posture: IAutoMovieMotionHumanPosture,
      forward: number,
      side: number,
    ): IAutoMovieMotionHumanPosture => bend(posture, forward, side);
  const pelvisPitch: ReturnType<typeof prepareHumanTrunkPosePelvisPitch> =
    prepareHumanTrunkPosePelvisPitch();
  const pelvisRoom: ReturnType<typeof prepareHumanTrunkPosePelvisRoom> =
    prepareHumanTrunkPosePelvisRoom(body);
  return (
    posture: IAutoMovieMotionHumanPosture,
    forward: number,
    side: number,
  ): IAutoMovieMotionHumanPosture => {
    const pelvis: number = pelvisPitch(forward, pelvisRoom(posture));
    return pivot(bend(posture, forward - pelvis, 0), {
      pitch: pelvis,
      roll: -side,
    });
  };
}

/*
 * Refuse a stated lean the share's joints cannot take at its peak from the
 * posture at the window's opening: the spine's room on each axis, the spine's
 * room left after the pelvis's rhythm share, or the hips' flexion room.
 */
function admit(
  body: IAutoMovieMotionHumanActionContext["body"],
  opening: IAutoMovieMotionHumanPosture,
  props: IStated,
  azimuth: number,
): void {
  const radians: number = (azimuth * Math.PI) / 180;
  const cosine: number = Math.cos(radians);
  const sine: number = Math.sin(radians);
  const asked: number = props.angle * props.influence.peak;
  // The largest angle along this direction each axis allows.
  let largest: number = Infinity;
  if (props.share === "ankles") {
    // A tip about the planted ankles dorsiflexes both (forward) or plantar
    // flexes them (backward) by its part along the facing: the room is the
    // least either ankle has left that way from the opening posture.
    const feet: readonly IAnkle[] = [
      { range: props.ankle.left, now: opening.joints.leftFoot?.[0] ?? 0 },
      { range: props.ankle.right, now: opening.joints.rightFoot?.[0] ?? 0 },
    ];
    if (Math.abs(cosine) > 0)
      for (const { range, now } of feet) {
        if (range === undefined) continue;
        const room: number =
          cosine > 0 ? range.maximum - now : now - range.minimum;
        largest = Math.min(largest, Math.max(0, room) / Math.abs(cosine));
      }
  } else if (props.share === "spine") {
    if (Math.abs(cosine) > 0)
      largest = Math.min(
        largest,
        prepareHumanTrunkPoseBendRoom(body, 0, props.weights)(
          opening,
          Math.sign(cosine),
        ) / Math.abs(cosine),
      );
    if (Math.abs(sine) > 0)
      largest = Math.min(
        largest,
        prepareHumanTrunkPoseBendRoom(body, 1, props.weights)(
          opening,
          Math.sign(sine),
        ) / Math.abs(sine),
      );
  } else if (cosine > 0) {
    const pelvis: number = prepareHumanTrunkPosePelvisRoom(body)(opening);
    if (props.share === "hips") largest = pelvis / cosine;
    else {
      // The rhythm gives the pelvis 0.64 of a forward lean up to its room
      // and the spine the rest: the spine fills first while the pelvis's
      // share fits its room, and takes everything beyond the room after.
      const spine: number = prepareHumanTrunkPoseBendRoom(
        body,
        0,
        props.weights,
      )(opening, 1);
      const rhythm: number = HUMAN_TRUNK_POSE_RHYTHM.pelvis;
      largest =
        (spine / (1 - rhythm) <= pelvis / rhythm
          ? spine / (1 - rhythm)
          : spine + pelvis) / cosine;
    }
  }
  if (asked > largest)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "angle",
      value: props.angle,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: largest / props.influence.peak,
        unit: "degrees",
        open: "minimum",
      },
      reason: `the ${props.share} share takes ${largest.toFixed(1)} degrees of lean that way from where the trunk stands, short of the ${asked.toFixed(1)} asked`,
      fix: "lean less, or share the lean with the hips",
    });
}

/* An ankle's flexion range and its flexion as the window opens, degrees. */
interface IAnkle {
  range: IAutoMovieMotionHumanLimits.IRange | undefined;
  now: number;
}

/*
 * A direction over a window: the facing at its opening turned by a heading, or
 * the way from the hips to a target's origin, read once at the opening unless
 * the target is tracked live.
 */
function prepareDirection(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionHumanTrunkTarget | undefined,
  opening: IAutoMovieMotionHumanPosture,
  start: number,
  heading: number = 0,
): IDirection {
  if (target === undefined) {
    const facing: number = opening.yaw + heading;
    return {
      live: false,
      azimuth: (posture: IAutoMovieMotionHumanPosture): number =>
        facing - posture.yaw,
    };
  }
  const wayTo: (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ) => IAutoMovieVector3 = prepareWayTo(context, target);
  const way: IAutoMovieVector3 = wayTo(opening, start);
  const live: boolean = target.track === "live";
  return {
    live,
    azimuth: (posture: IAutoMovieMotionHumanPosture, t: number): number => {
      const local: IAutoMovieVector3 = prepareHumanFrameLocal({
        origin: { x: 0, y: 0, z: 0 },
        yaw: posture.yaw,
      })(live ? wayTo(posture, t) : way);
      return (Math.atan2(local.x, local.z) * 180) / Math.PI;
    },
  };
}

/*
 * The way from the hips to a target's origin at a second, or away from it. The
 * hips' world point on a posture is the root plus the rest hips turned by the
 * posture's heading.
 */
function prepareWayTo(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionHumanTrunkTarget,
): (posture: IAutoMovieMotionHumanPosture, t: number) => IAutoMovieVector3 {
  const frame: (t: number) => IAutoMovieRigidTransform = prepareHumanFrame(
    context,
    target.target,
  )().at;
  const rest: IAutoMovieVector3 =
    context.body.rest[AutoMovieEngineBoneIndex.hips]!;
  const sign: number = target.away === true ? -1 : 1;
  return (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ): IAutoMovieVector3 =>
    AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.subtract(
        frame(t).position,
        AutoMovieEngineVector3.add(
          posture.root,
          AutoMovieEngineQuaternion.rotateVector(
            humanPostureHeading(posture),
            rest,
          ),
        ),
      ),
      sign,
    );
}

/*
 * The last second whose goal a lean reads (`IWithinLean.readEnd`): `holdEnd` when
 * absent, `end` when that is absent too.
 */
function readOf(lean: IAutoMovieMotionHumanTrunk.IWithinLean): number {
  return lean.readEnd ?? lean.holdEnd ?? lean.end;
}

/*
 * A goal's held weight at a second: 0 at its `start`, minimum-jerk to 1 at
 * `time`, 1 until `holdEnd` (`end` when absent), back to 0 at `end`.
 */
function prepareHeld(
  lean: IAutoMovieMotionHumanTrunk.IWithinLean,
): (t: number) => number {
  const influence: IAutoMovieMotionInfluence = {
    start: lean.start,
    end: lean.end,
    rise: lean.time - lean.start,
    fall: lean.end - (lean.holdEnd ?? lean.end),
    peak: 1,
  };
  return AutoMovieEngineMotionStack.prepareWeight(influence);
}

/* A held prop's wrist goal. */
interface IWithinHeld {
  side: AutoMovieHumanSide;
  read: HumanReachTrajectoryRead;
}

/* A goal, the reach it may use and, for a held prop, its wrist goal. */
interface IWrist {
  lean: IAutoMovieMotionHumanTrunk.IWithinLean;
  reach: number;
  held?: IWithinHeld;
}

/* The arm a goal's hinge reads: a held prop's, a hand's, else the right. */
function sideOf(goal: IWrist): AutoMovieHumanSide {
  const effector: IAutoMovieMotionHumanEffectorGoal["effector"] =
    goal.lean.goal.effector;
  return goal.held?.side ?? (effector.type === "hand" ? effector.side : "right");
}

/*
 * A goal as the trunk's hinge reads it at a second: the goal's point on its
 * target and the reach it may use, with its approach in the world. For a hand,
 * the hinge carries the arm's shoulder and the reach is its margin's; the
 * hand's goal point stands in for its wrist, which lies within a hand's depth
 * of it. A held prop uses the exact wrist goal, which can differ from its
 * working tip by the whole length of a tool. For a head point, the hinge
 * carries the point on the posture so far and applies the goal's tolerance.
 */
function prepareWrist(
  context: IAutoMovieMotionHumanActionContext,
  goal: IWrist,
): (
  posture: IAutoMovieMotionHumanPosture,
  t: number,
) => IHumanTrunkPoseWrist {
  const { lean, reach, held } = goal;
  const effector: IAutoMovieMotionHumanEffectorGoal["effector"] =
    lean.goal.effector;
  const frame: (t: number) => IAutoMovieRigidTransform = prepareHumanFrame(
    context,
    lean.goal.target,
  )().at;
  const side: AutoMovieHumanSide = sideOf(goal);
  const surfacePoint:
    | ((posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3)
    | undefined =
    effector.type === "head"
      ? prepareHeadPoint(context, effector.point ?? "forehead")
      : effector.type === "back" || effector.type === "chest"
        ? prepareTrunkPoint(
            context,
            effector.type === "back" ? "upperBack" : "sternum",
          )
        : undefined;
  const approach: IAutoMovieVector3 | undefined = lean.goal.approach;
  const offset: IAutoMovieVector3 | undefined = lean.goal.offset?.position;
  return (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ): IHumanTrunkPoseWrist => {
    const { position, rotation }: IAutoMovieRigidTransform = frame(t);
    return {
      side,
      ...(surfacePoint === undefined ? {} : { from: surfacePoint(posture) }),
      ...(approach === undefined
        ? {}
        : {
            approach: AutoMovieEngineQuaternion.rotateVector(
              rotation,
              approach,
            ),
          }),
      point:
        held?.read(posture, t).point ??
        (offset === undefined
          ? position
          : AutoMovieEngineVector3.add(
              position,
              AutoMovieEngineQuaternion.rotateVector(rotation, offset),
            )),
      rotation,
      reach,
    };
  };
}

/*
 * A head point's world place on a posture: the body's surface region of that
 * name on its bone, read by forward kinematics of the posture's set joints
 * (the head rides the trunk, whatever the limb goals do).
 */
function prepareHeadPoint(
  context: IAutoMovieMotionHumanActionContext,
  point: NonNullable<IAutoMovieMotionHumanEffectorHead["point"]>,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 {
  return prepareTrunkPoint(context, headRegion(point));
}

/** Evaluate one surface point on the prepared trunk posture. */
function prepareTrunkPoint(
  context: IAutoMovieMotionHumanActionContext,
  name: AutoMovieHumanoidRegion,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieVector3 {
  const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
  const region: IAutoMovieHumanoidSurfaces.IFrame = body.surfaces.regions[name];
  const requested: readonly AutoMovieHumanoidBone[] = [region.bone];
  const index: number = AutoMovieEngineBoneIndex[region.bone];
  const authored: ReturnType<typeof prepareAuthoredHumanTrunkPose> =
    prepareAuthoredHumanTrunkPose(body);
  const posed: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    requested,
  );
  return (posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 => {
    const bone: IAutoMovieResolvedBone = posed(
      authored(posture, posture.joints),
    )[index]!;
    return AutoMovieEngineVector3.add(
      bone.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(bone.worldRotation, region.point),
    );
  };
}

/*
 * How near a head point must come to its goal, metres: the goal's own
 * position tolerance (a ball's radius, or a box's least half extent), else the
 * defaults' contact point.
 */
function headTolerance(
  goal: IAutoMovieMotionHumanEffectorGoal,
  contact: number,
): number {
  const position: IAutoMovieMotionGoal.ITolerance["position"] =
    goal.tolerance?.position;
  if (position === undefined) return contact;
  if (position.type === "ball") return position.radius;
  return (
    Math.min(
      position.upper.x - position.lower.x,
      position.upper.y - position.lower.y,
      position.upper.z - position.lower.z,
    ) / 2
  );
}

/** The maximum backward hinge from the original backToBack staging law. */
const BACK_HINGE: number = 25;

/** Share a head-righting pitch between the neck and head within their ranges. */
function rightHead(
  posture: IAutoMovieMotionHumanPosture,
  pitch: number,
  limits: IAutoMovieMotionHumanLimits["joints"],
): IAutoMovieMotionHumanPosture {
  const neck: number = posture.joints.neck?.[0] ?? 0;
  const head: number = posture.joints.head?.[0] ?? 0;
  const neckRange = limits.neck?.flexion;
  const headRange = limits.head?.flexion;
  const headMin: number = (headRange?.minimum ?? head) - head;
  const headMax: number = (headRange?.maximum ?? head) - head;
  const neckMin: number = (neckRange?.minimum ?? neck) - neck;
  const neckMax: number = (neckRange?.maximum ?? neck) - neck;
  const total: number = Math.min(
    headMax + neckMax,
    Math.max(headMin + neckMin, pitch),
  );
  const atNeck: number = Math.min(
    neckMax,
    total - headMin,
    Math.max(neckMin, total - headMax, total / 2),
  );
  return {
    ...posture,
    joints: {
      ...posture.joints,
      neck: added(posture.joints.neck, [atNeck, 0, 0], 1),
      head: added(posture.joints.head, [total - atNeck, 0, 0], 1),
    },
  };
}

/** The hinge nearest upright in an admitted interval. */
function closestHinge([low, high]: readonly [number, number]): number {
  return Math.min(high, Math.max(low, 0));
}

/** Whether a hinge must carry its own surface point. */
function isTrunkPoint(type: IAutoMovieMotionHumanEffector["type"]): boolean {
  return type === "head" || type === "chest" || type === "back";
}

/* A goal as a hinge keeps it within reach. */
interface IHinge {
  lean: IAutoMovieMotionHumanTrunk.IWithinLean;

  /* The arm whose shoulder the hinge carries; none for a head point. */
  arm: AutoMovieHumanSide | null;

  /* The goal on a posture at a second. */
  wrist: (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ) => IHumanTrunkPoseWrist;

}

/* The fitted hinge interval and the goals fully held at the key. */
interface IHingeKey {
  key: IInfluenceKeyTime;
  beneath: IAutoMovieMotionHumanPosture;
  held: readonly (IHumanTrunkPoseWrist | undefined)[];
  low: number;
  high: number;
}

/*
 * The hinge that keeps one hand goal within its reach at a second of its hold.
 */
function prepareHinge(
  context: IAutoMovieMotionHumanActionContext,
  goal: IWrist,
): IHinge {
  return {
    lean: goal.lean,
    arm: isTrunkPoint(goal.lean.goal.effector.type) ? null : sideOf(goal),
    wrist: prepareWrist(context, goal),
  };
}

/*
 * The shoulder-to-hand distance a margin lets the arm use, metres: a share of
 * the arm's length, or the reach at the elbow's least flexion by the law of
 * cosines.
 */
function armReach(
  context: IAutoMovieMotionHumanActionContext,
  margin: NonNullable<IAutoMovieMotionHumanEffectorGoal["margin"]>,
): number {
  const upper: number = context.body.measure.upperArm;
  const fore: number = context.body.measure.forearm;
  if (margin.type === "share") return margin.share * (upper + fore);
  // The elbow's flexion ? leaves the shoulder and wrist sqrt(u짼 + f짼 +
  // 2uf cos ?) apart: the whole arm at ? = 0.
  const flexion: number = (margin.least * Math.PI) / 180;
  return Math.sqrt(
    upper * upper + fore * fore + 2 * upper * fore * Math.cos(flexion),
  );
}
