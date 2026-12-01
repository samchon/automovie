import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineGravity,
  AutoMovieEngineMotionChain,
  AutoMovieEngineMotionStack,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  AutoMovieMotionHumanChannel,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionChain,
  IAutoMovieMotionChainFabrik,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanEffectorHead,
  IAutoMovieMotionHumanJoints,
  IAutoMovieMotionHumanLimits,
  IAutoMovieMotionHumanModifier,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanTrunk,
  IAutoMovieMotionHumanTrunkKnee,
  IAutoMovieMotionHumanTrunkTarget,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionInfluence,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanHeadShare } from "../compose/internal/AutoMovieMotionHumanHead";
import { placeHumanRoot } from "../compose/internal/AutoMovieMotionHumanRoot";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { HumanFrame } from "../posture/internal/HumanFrame";
import { authoredHumanTrunkPose } from "../posture/internal/authoredHumanTrunkPose";
import { humanPostureHeading } from "../posture/internal/humanPostureHeading";
import { minimizeHumanBrent } from "../posture/internal/minimizeHumanBrent";
import { poseBones } from "../posture/internal/poseBones";
import { AutoMovieMotionHumanDefaults } from "./AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanFrame } from "./AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanLimits } from "./AutoMovieMotionHumanLimits";
import { AutoMovieMotionHumanVariation } from "./AutoMovieMotionHumanVariation";
import { pendingAuthoringMember } from "./internal/pendingAuthoringMember";
import type { IHumanTrunkPoseSpinal } from "../compose/internal/IHumanTrunkPoseSpinal";
import type { IHumanTrunkPoseKneeAngles } from "../compose/internal/IHumanTrunkPoseKneeAngles";
import type { HumanTrunkPoseKneeAtShare } from "../compose/internal/HumanTrunkPoseKneeAtShare";
import type { IHumanTrunkPoseWrist } from "../compose/internal/IHumanTrunkPoseWrist";
import {
  HUMAN_TRUNK_POSE_RHYTHM,
  humanTrunkPoseAbout,
  humanTrunkPoseBalanced,
  humanTrunkPoseBend,
  humanTrunkPoseBendRoom,
  humanTrunkPoseHingeNearest,
  humanTrunkPoseHingeNeeded,
  humanTrunkPoseHingeRoom,
  humanTrunkPoseHingeWithin,
  humanTrunkPoseKneeAngles,
  humanTrunkPoseKneeInclineReach,
  humanTrunkPoseKneeLegs,
  humanTrunkPoseLean,
  humanTrunkPosePelvisPitch,
  humanTrunkPosePelvisRoom,
  humanTrunkPosePivot,
  humanTrunkPoseSettle,
  humanTrunkPoseTip,
  humanTrunkPoseTwist,
  humanTrunkPoseTwistRoom,
  prepareHumanTrunkPoseCrouch,
} from "../compose/internal/HumanTrunkPose";
import type { IHumanChainPrepared } from "../compose/internal/IHumanChainPrepared";
import type { IHumanChainPlaced } from "../compose/internal/IHumanChainPlaced";
import {
  humanChainBetween,
  humanChainPlace,
  humanChainWrite,
  prepareHumanChain,
} from "../compose/internal/motionHumanChain";
import type { HumanReachTrajectoryRead } from "../compose/internal/HumanReachTrajectoryRead";
import { humanReachTrajectoryArm } from "../compose/internal/motionHumanReachTrajectory";
import { humanTrunkPoseCrouched } from "../compose/internal/HumanTrunkPose";
import type { IHumanTrunkPoseCrouchFit } from "../compose/internal/IHumanTrunkPoseCrouchFit";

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
 *     from: "approach",
 *     to: "end",
 *     toward: { type: "heading", azimuth: 0 },
 *     angle: 15,
 *   });
 */
export namespace AutoMovieMotionHumanTrunk {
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
   * full weight, last full weight and close as their `from`, `at`, `until` and
   * `to`; the act's `within` solves them.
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
   * @todo A back or chest goal in `within` is not implemented: a lean that
   *   gives one throws until its body lands.
   * @todo Returns a stateful part; its body must prepare an
   *   `IAutoMovieMotionHumanPreparedPart` and return that.
   */
  export function lean<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanTrunk.ILean<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    const { influence, variations } = led(
      context,
      props,
      props.phases.influence(props),
    );
    if (
      (props.within ?? []).some(
        (goal: IAutoMovieMotionHumanEffectorGoal): boolean =>
          goal.effector.type === "back" || goal.effector.type === "chest",
      )
    )
      return pendingAuthoringMember(
        "AutoMovieMotionHumanTrunk.lean (back or chest within)",
        [context, props],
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
    const uses: IAutoMovieMotionHumanDefault.IUse[] = [];
    // The spine's shares are read only when the spine takes part of the lean.
    const weights: IHumanTrunkPoseSpinal =
      props.toward === undefined ||
      angle === undefined ||
      share === "hips" ||
      share === "ankles"
        ? { lumbar: 0, thoracic: 0, cervical: 0 }
        : {
            lumbar: defaulted(context, "trunk.share.lumbar", uses),
            thoracic: defaulted(context, "trunk.share.thoracic", uses),
            cervical: defaulted(context, "trunk.share.cervical", uses),
          };
    return part({
      primitives:
        props.toward === undefined || (angle === undefined && !travel)
          ? []
          : [
              stated(context, {
                toward: props.toward,
                angle: angle ?? 0,
                share,
                shift: props.shift ?? 0,
                weights,
                influence,
                ankle:
                  share === "ankles"
                    ? {
                        left: AutoMovieMotionHumanLimits.of(context).joints
                          .leftFoot?.flexion,
                        right:
                          AutoMovieMotionHumanLimits.of(context).joints
                            .rightFoot?.flexion,
                      }
                    : { left: undefined, right: undefined },
              }),
            ],
      defaults: uses,
      variations,
      leans: goals.map(
        (
          goal: IAutoMovieMotionHumanEffectorGoal,
        ): IAutoMovieMotionHumanAuthoring.ILean => ({
          goal,
          from: influence.from,
          at: influence.from + influence.rise,
          until: influence.to - influence.fall,
          to: influence.to,
        }),
      ),
    });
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
   * comes nearer. Before `at` the goal's hinge is the one at `at`, and after
   * `read` (`until` when absent) the one at `read`: a hold whose base and goal
   * are fixed keeps its pose, so a goal read at `at` alone holds one lean. The
   * hinge at a second is the largest over the goals of each goal's hinge times
   * its weight there: 0 at `from`, rising minimum-jerk to 1 at `at`, 1 until
   * `until`, falling back to 0 at `to`. The weight's rate is 0 at `at` and
   * `until`, but a goal that moves through them carries its own rate into the
   * lean. The hip joints stay where they are, so the legs keep their goals.
   *
   * When the act is prepared, each goal's hinges at `at` and at `read` are
   * solved once, and its largest need from `at` to `read` is found on a grid of
   * 16 intervals refined by Brent's method (Brent 1973), the goal refused there
   * if the hips' flexion cannot give it. A sample reads the goal only strictly
   * between `at` and `read`.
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
   * @todo Returns a stateful part; its body must prepare an
   *   `IAutoMovieMotionHumanPreparedPart` and return that.
   */
  export function within(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanTrunk.IWithin,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    if (props.leans.length === 0) return part({});
    props.leans.forEach(
      (lean: IAutoMovieMotionHumanAuthoring.ILean, i: number): void => {
        const type: IAutoMovieMotionHumanEffector["type"] =
          lean.goal.effector.type;
        if (type !== "hand" && type !== "head" && type !== "held")
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: `leans[${i}].goal.effector`,
            value: type,
            feasible: {
              kind: "alternatives",
              values: ["hand", "head", "held"],
            },
            reason: `the trunk keeps a hand or held prop within reach or carries a head point onto a goal, not a ${type}`,
            fix: "lean for a hand, head or held prop, or state the lean with toward and angle",
          });
      },
    );
    const influence: IAutoMovieMotionInfluence = {
      from: Math.min(
        ...props.leans.map(
          (lean: IAutoMovieMotionHumanAuthoring.ILean): number => lean.from,
        ),
      ),
      to: Math.max(
        ...props.leans.map(
          (lean: IAutoMovieMotionHumanAuthoring.ILean): number => lean.to,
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
    const uses: IAutoMovieMotionHumanDefault.IUse[] = [];
    const least: number | undefined = props.leans.some(
      (lean: IAutoMovieMotionHumanAuthoring.ILean): boolean =>
        lean.goal.effector.type !== "head" && lean.goal.margin === undefined,
    )
      ? defaulted(context, "reach.margin", uses)
      : undefined;
    const contact: number | undefined = props.leans.some(
      (lean: IAutoMovieMotionHumanAuthoring.ILean): boolean =>
        lean.goal.effector.type === "head" &&
        lean.goal.tolerance?.position === undefined,
    )
      ? defaulted(context, "contact.point", uses)
      : undefined;
    const reaches: readonly number[] = props.leans.map(
      (lean: IAutoMovieMotionHumanAuthoring.ILean): number =>
        lean.goal.effector.type === "head"
          ? headTolerance(lean.goal, contact ?? 0)
          : armReach(
              context,
              lean.goal.margin ?? { type: "bend", least: least ?? 0 },
            ),
    );
    const wristGoals: readonly (IWithinHeld | undefined)[] = props.leans.map(
      (lean: IAutoMovieMotionHumanAuthoring.ILean): IWithinHeld | undefined => {
        const effector: IAutoMovieMotionHumanEffector = lean.goal.effector;
        if (effector.type !== "held") return undefined;
        const side: AutoMovieHumanSide =
          lean.side ??
          (context.entry.holds.left === effector.prop ? "left" : "right");
        return {
          side,
          read: humanReachTrajectoryArm(context, {
            side,
            goal: { ...lean.goal, delay: 0 },
            shape: "relaxed",
            opening: lean.at,
            contact: lean.at,
            back: 0,
            uses,
            variations: [],
          }),
        };
      },
    );
    // Each goal's hinge at `at` and at `read`, solved once when the act is
    // prepared on the same reader every write reads: the lean holds the one
    // at `at` while it rises and the one at `read` after it, so a sample
    // reads the goal only between them.
    const ends: { at: number; read: number }[] = [];
    const modifier: IAutoMovieMotionHumanModifier = {
      name: "trunk.within",
      stage: "aim",
      channels: ["root", "trunk"],
      influence,
      prepare: (prepare: IAutoMovieMotionHumanModifier.IPrepare): void =>
        props.leans.forEach(
          (lean: IAutoMovieMotionHumanAuthoring.ILean, i: number): void => {
            admitWithin(
              context,
              lean,
              reaches[i]!,
              prepare.before,
              `leans[${i}].goal.target`,
              wristGoals[i],
            );
            const at: number = needed(
              context,
              lean,
              reaches[i]!,
              prepare.before,
              lean.at,
              wristGoals[i],
            );
            const read: number = readOf(lean);
            ends[i] = {
              at,
              read:
                read === lean.at
                  ? at
                  : needed(
                      context,
                      lean,
                      reaches[i]!,
                      prepare.before,
                      read,
                      wristGoals[i],
                    ),
            };
          },
        ),
      write: (
        write: IAutoMovieMotionHumanModifier.IWrite,
      ): IAutoMovieMotionHumanPosture => {
        const hinge: number = props.leans.reduce(
          (
            most: number,
            lean: IAutoMovieMotionHumanAuthoring.ILean,
            i: number,
          ): number => {
            const weight: number = held(lean, write.seconds);
            if (weight === 0) return most;
            const read: number = readOf(lean);
            const seconds: number = Math.min(
              read,
              Math.max(lean.at, write.seconds),
            );
            const end: { at: number; read: number } | undefined = ends[i];
            const need: number =
              end !== undefined && seconds === lean.at
                ? end.at
                : end !== undefined && seconds === read
                  ? end.read
                  : needed(
                      context,
                      lean,
                      reaches[i]!,
                      write.before,
                      seconds,
                      wristGoals[i],
                    );
            return Math.max(most, weight * need);
          },
          0,
        );
        return hinge === 0
          ? write.posture
          : humanTrunkPoseLean(context.body, write.posture, hinge);
      },
    };
    return part({ modifiers: [modifier], defaults: uses });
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
   * The part is a primitive on the trunk, and on the head with `righting`; it
   * reports the two twist shares it read and names no events.
   *
   * @param context The occurrence's context.
   * @param props The phases, the window, the yaw or target and the righting.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `by.degrees` or
   *   `by.target` when the lumbar and thoracic joints cannot take the yaw from
   *   the posture at the window's opening, with `feasible` the yaw they take on
   *   that side (fix: turn less, or turn the feet with a step first).
   * @todo Returns a stateful part; its body must prepare an
   *   `IAutoMovieMotionHumanPreparedPart` and return that.
   */
  export function turn<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanTrunk.ITurn<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    const influence: IAutoMovieMotionInfluence = props.phases.influence(props);
    const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
    const righting: boolean = props.righting ?? false;
    const direction: IDirection = prepareDirection(
      context,
      props.by.type === "yaw" ? undefined : props.by,
      influence.from,
    );
    // The turn's split between the lumbar and the thoracic spine.
    const uses: IAutoMovieMotionHumanDefault.IUse[] = [];
    const weights: IHumanTrunkPoseSpinal = {
      lumbar: defaulted(context, "trunk.twist.lumbar", uses),
      thoracic: defaulted(context, "trunk.twist.thoracic", uses),
      cervical: 0,
    };
    function yaw(
      posture: IAutoMovieMotionHumanPosture,
      seconds: number,
      before?: IAutoMovieMotionHumanPrimitive.Reader,
    ): number {
      return props.by.type === "yaw"
        ? props.by.degrees
        : direction.azimuth(posture, seconds, before);
    }
    return part({
      primitives: [
        {
          channels: righting ? ["trunk", "head"] : ["trunk"],
          from: influence.from,
          to: influence.to,
          prepare: (before: IAutoMovieMotionHumanPrimitive.Reader): void => {
            const opening: IAutoMovieMotionHumanPosture = before(
              influence.from,
            );
            direction.prepare(opening, before);
            const asked: number =
              yaw(opening, influence.from, before) * influence.peak;
            const room: number = humanTrunkPoseTwistRoom(
              body,
              opening,
              Math.sign(asked),
              weights,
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
          },
          write: (
            posture: IAutoMovieMotionHumanPosture,
            seconds: number,
            before?: IAutoMovieMotionHumanPrimitive.Reader,
          ): IAutoMovieMotionHumanPosture => {
            const weight: number = AutoMovieEngineMotionStack.weight(
              influence,
              seconds,
            );
            return weight === 0
              ? posture
              : humanTrunkPoseTwist(
                  body,
                  posture,
                  yaw(posture, seconds, before) * weight,
                  weights,
                  righting,
                );
          },
        },
      ],
      defaults: uses,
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
   * @todo Returns a stateful part; its body must prepare an
   *   `IAutoMovieMotionHumanPreparedPart` and return that.
   */
  export function crouch<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanTrunk.ICrouch<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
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
    const uses: IAutoMovieMotionHumanDefault.IUse[] = [];
    const heel: number =
      knee?.heels === "up" ? defaulted(context, "crouch.heel", uses) : 0;
    // The heel lift and the leg's angles of a knee depth, refused now: they
    // read the range table alone.
    const angles: IHumanTrunkPoseKneeAngles | undefined =
      knee === undefined
        ? undefined
        : humanTrunkPoseKneeAngles(
            knee.degrees,
            heel,
            defaulted(context, "crouch.ankle", uses),
            "depth.degrees",
          );
    const peaks: { ankle: number; pelvis: number } | undefined =
      knee === undefined
        ? undefined
        : {
            ankle: defaulted(context, "crouch.anklePeak", uses),
            pelvis: defaulted(context, "crouch.pelvisPeak", uses),
          };
    const pitch: number =
      knee === undefined
        ? props.pitch
        : Math.min(props.pitch, humanTrunkPoseKneeInclineReach());
    function prepared(standing: IAutoMovieMotionHumanPosture): Lower {
      if (angles === undefined) {
        // No balance shift is added: a law asks
        // `AutoMovieMotionHumanBalance.keep` for one.
        const lower: IHumanTrunkPoseCrouchFit =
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
          );
        return (
          posture: IAutoMovieMotionHumanPosture,
          seconds: number,
        ): IAutoMovieMotionHumanPosture =>
          humanTrunkPoseCrouched(lower, posture, AutoMovieEngineMotionStack.weight(influence, seconds));
      }
      const atShare: HumanTrunkPoseKneeAtShare = humanTrunkPoseKneeLegs({
        body: context.body,
        yaw: standing.yaw,
        heel,
        dorsiflexion: angles.dorsiflexion,
        shankTilt: angles.shankTilt,
        thighTilt: angles.thighTilt,
        standing,
      });
      // The ankle and the pelvis each reach their peak early in the descent
      // and hold it; the knee, the hips and the spine take the whole descent.
      // The rise is the descent; the ascent was not measured, so every joint
      // returns on the one fall.
      const ankle: IAutoMovieMotionInfluence = {
        ...influence,
        rise: influence.rise * peaks!.ankle,
      };
      const pelvis: IAutoMovieMotionInfluence = {
        ...influence,
        rise: influence.rise * peaks!.pelvis,
      };
      return (
        posture: IAutoMovieMotionHumanPosture,
        seconds: number,
        resolution?: Parameters<IAutoMovieMotionHumanPrimitive["write"]>[3],
      ): IAutoMovieMotionHumanPosture =>
        atShare(posture, {
          knee: AutoMovieEngineMotionStack.weight(influence, seconds),
          ankle: AutoMovieEngineMotionStack.weight(ankle, seconds),
          pelvis: AutoMovieEngineMotionStack.weight(pelvis, seconds),
        })(pitch, resolution);
    }
    let lower: Lower | undefined;
    return part({
      primitives: [
        {
          channels: [
            "root",
            "trunk",
            ...legs.map(
              (side: AutoMovieHumanSide): AutoMovieMotionHumanChannel =>
                `${side}Leg`,
            ),
          ],
          from: influence.from,
          to: influence.to,
          prepare: (before: IAutoMovieMotionHumanPrimitive.Reader): void => {
            // The feet are read once, where the posture at the window's
            // opening puts them.
            lower = prepared(before(influence.from));
          },
          write: (
            posture: IAutoMovieMotionHumanPosture,
            seconds: number,
            before?: IAutoMovieMotionHumanPrimitive.Reader,
            resolution?: Parameters<IAutoMovieMotionHumanPrimitive["write"]>[3],
          ): IAutoMovieMotionHumanPosture => {
            lower ??= prepared(before?.(influence.from) ?? posture);
            return lower(posture, seconds, resolution);
          },
        },
      ],
      defaults: uses,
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
   * The goal is read at every second when it is `live` (the default for a site
   * on another entity), a reaction `delay` earlier until `at`, and once at
   * `from` when it is `frozen` (the default for any other frame). The chain
   * from the spine up to the head is solved under each joint's range by the
   * engine's chain reach (`AutoMovieEngineMotionChain.reach`, FABRIK, Aristidou
   * and Lasenby 2011), cold-started from the posture before it at each second,
   * and each joint turns from where that posture holds it toward its solved
   * rotation by the weight: 0 at `from`, rising minimum-jerk to 1 at `at`, held
   * to `until` (`at` when absent), falling back to 0 at `to`. With `turn`, the
   * neck and the head first turn by it, half each, so the noses clear in a
   * cheek kiss and the head point still lands on the goal. With `lean`, the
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
   *     from: "start",
   *     at: "contact",
   *     until: "release",
   *     to: "end",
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
   *   the phases' influence refuses its window, when `at` comes before `from`
   *   or `to` before `until` (fix: order the instants from, at, until, to);
   *   `reach` on `goal.target` when, at `at` or at `until`, no pose of the
   *   spine and the neck within their ranges brings the head point within the
   *   `contact.point` default of the goal, with `value` the miss in metres
   *   (fix: bring the target nearer the head, or step or lean closer first).
   * @todo `recourse` is not implemented: a head reach that gives it throws
   *   until its body lands.
   * @todo Returns a stateful part; its body must prepare an
   *   `IAutoMovieMotionHumanPreparedPart` and return that.
   */
  export function head<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanTrunk.IHead<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    if (props.recourse !== undefined)
      return pendingAuthoringMember(
        "AutoMovieMotionHumanTrunk.head (recourse)",
        [context, props],
      );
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
    const at: number = props.phases.at(props.at);
    const until: number = props.phases.at(props.until ?? props.at);
    const influence: IAutoMovieMotionInfluence = props.phases.influence({
      from: props.from,
      to: props.to,
      rise: at - props.phases.at(props.from),
      fall: props.phases.at(props.to) - until,
    });
    const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
    const headContact: NonNullable<IAutoMovieMotionHumanEffectorHead["point"]> =
      effector.point ?? "forehead";
    const region: IAutoMovieHumanoidSurfaces.IFrame =
      body.surfaces.regions[HEAD_REGIONS[headContact]];
    const chain: IHumanChainPrepared = prepareHumanChain(
      body,
      humanChainBetween(body, "spine", region.bone) ?? [region.bone],
    );
    const uses: IAutoMovieMotionHumanDefault.IUse[] = [];
    const tolerance: IAutoMovieMotionHumanDefault.INumbered =
      AutoMovieMotionHumanDefaults.number(context, { key: "contact.point" });
    uses.push(tolerance.use);
    const goal: IAutoMovieMotionHumanEffectorGoal = props.goal;
    const target: IAutoMovieMotionFrameTarget = goal.target;
    const live: boolean =
      goal.track === "live" ||
      (goal.track === undefined &&
        "entity" in target &&
        target.entity !== undefined &&
        target.entity !== context.subject);
    function point(
      seconds: number,
      before: IAutoMovieMotionHumanPrimitive.Reader | undefined,
    ): IAutoMovieVector3 {
      const read: number = live ? seconds : influence.from;
      const frame: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(
        context,
        {
          target,
          seconds: read,
          before,
          ...(goal.delay !== undefined && read < at
            ? { delay: goal.delay }
            : {}),
        },
      );
      return goal.offset === undefined
        ? frame.position
        : AutoMovieEngineVector3.add(
            frame.position,
            AutoMovieEngineQuaternion.rotateVector(
              frame.rotation,
              goal.offset.position,
            ),
          );
    }
    // The head's turn, shared by the neck and the head, held inside the solve.
    const turn: IAutoMovieMotionHumanJoints.Angles | undefined =
      props.turn === undefined || props.turn === 0
        ? undefined
        : humanHeadShare(2, props.turn);
    // The posture the chain starts from at a weight: turned, then hinged at
    // the hips by the weight of the hinge that carries the head point nearest
    // the goal.
    function staged(
      posture: IAutoMovieMotionHumanPosture,
      goalPoint: IAutoMovieVector3,
      weight: number,
    ): IAutoMovieMotionHumanPosture {
      let out: IAutoMovieMotionHumanPosture = posture;
      if (turn !== undefined) {
        const joints: IAutoMovieMotionHumanPosture["joints"] = {
          ...out.joints,
        };
        for (const bone of ["neck", "head"] as const) {
          const was: readonly [number, number, number] = joints[bone] ?? [
            0, 0, 0,
          ];
          const more: readonly [number, number, number] = turn[bone]!;
          joints[bone] = [
            was[0] + more[0] * weight,
            was[1] + more[1] * weight,
            was[2] + more[2] * weight,
          ];
        }
        out = { ...out, joints };
      }
      if (props.lean !== true) return out;
      const hinge: number = humanTrunkPoseHingeNearest(
        body,
        out,
        headPoint(context, out, headContact),
        goalPoint,
      );
      return hinge === 0 ? out : humanTrunkPoseLean(body, out, hinge * weight);
    }
    function solve(
      posture: IAutoMovieMotionHumanPosture,
      seconds: number,
      before: IAutoMovieMotionHumanPrimitive.Reader | undefined,
      weight: number,
      from: readonly IAutoMovieQuaternion[] | undefined,
    ): ISolvedHead {
      const goalPoint: IAutoMovieVector3 = point(seconds, before);
      const start: IAutoMovieMotionHumanPosture = staged(
        posture,
        goalPoint,
        weight,
      );
      const placed: IHumanChainPlaced = humanChainPlace(
        body,
        chain,
        start,
      );
      return {
        start,
        placed,
        result: AutoMovieEngineMotionChain.reach({
          chain: chain.links,
          base: from ?? placed.base,
          parent: placed.parent,
          point: region.point,
          target: goalPoint,
          solver: from === undefined ? HEAD_KEY : HEAD_READ,
        }),
      };
    }
    // The chain solved at the arrival, where every read starts.
    let arrived: readonly IAutoMovieQuaternion[] | undefined;
    return part({
      primitives: [
        {
          channels:
            props.lean === true ? ["root", "trunk", "head"] : ["trunk", "head"],
          from: influence.from,
          to: influence.to,
          prepare: (before: IAutoMovieMotionHumanPrimitive.Reader): void => {
            arrived = undefined;
            for (const seconds of until > at ? [at, until] : [at]) {
              const result: IAutoMovieMotionChain.IReachResult = solve(
                before(seconds),
                seconds,
                before,
                1,
                undefined,
              ).result;
              const miss: number = result.residual;
              if (seconds === at) arrived = result.rotations;
              if (miss > tolerance.value)
                throw new AutoMovieMotionHumanRefusal({
                  kind: "reach",
                  axis: "goal.target",
                  value: miss,
                  reason: `at ${seconds.toFixed(3)} s the spine and the neck bring the head point no nearer than ${(miss * 1000).toFixed(1)} mm of the goal`,
                  fix: "bring the target nearer the head, or step or lean closer first",
                });
            }
          },
          write: (
            posture: IAutoMovieMotionHumanPosture,
            seconds: number,
            before?: IAutoMovieMotionHumanPrimitive.Reader,
          ): IAutoMovieMotionHumanPosture => {
            const weight: number = AutoMovieEngineMotionStack.weight(
              influence,
              seconds,
            );
            if (weight === 0) return posture;
            const solved: ISolvedHead = solve(
              posture,
              seconds,
              before,
              weight,
              arrived,
            );
            return humanChainWrite(
              body,
              chain,
              solved.start,
              solved.placed,
              solved.result.rotations.map(
                (
                  rotation: IAutoMovieQuaternion,
                  i: number,
                ): IAutoMovieQuaternion =>
                  weight === 1
                    ? rotation
                    : AutoMovieEngineQuaternion.slerp(
                        solved.placed.base[i]!,
                        rotation,
                        weight,
                      ),
              ),
            );
          },
        },
      ],
      defaults: uses,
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
   * @todo Returns a stateful part; its body must prepare an
   *   `IAutoMovieMotionHumanPreparedPart` and return that.
   */
  export function bow<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanTrunk.IBow<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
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
    return part({
      variations,
      primitives: [
        {
          channels: ["root", "trunk"],
          reads: ["root", "trunk"],
          from: influence.from,
          to: influence.to,
          prepare: (before: IAutoMovieMotionHumanPrimitive.Reader): void => {
            const room: number = humanTrunkPosePelvisRoom(
              body,
              before(influence.from),
            );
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
          },
          write: (
            posture: IAutoMovieMotionHumanPosture,
            seconds: number,
          ): IAutoMovieMotionHumanPosture => {
            const weight: number = AutoMovieEngineMotionStack.weight(
              influence,
              seconds,
            );
            return weight === 0
              ? posture
              : humanTrunkPoseTip(
                  body,
                  posture,
                  props.angle * weight,
                  back * weight,
                );
          },
        },
      ],
    });
  }

  /**
   * Moves the hips back along the facing under a limb held out ahead (a kick's
   * leg, a load at arm's length) and forward again as it returns, by the least
   * shift that puts the centre of mass of the posture at `at` over the feet
   * where they bear.
   *
   * Use it when a limb held out ahead would tip a standing body: a kick, a load
   * at arm's length, a long reach. For a lean the law states use `lean`; for a
   * general centre-of-mass hold over the feet use
   * `AutoMovieMotionHumanBalance.keep`. Skill reaches it only through
   * `prepares`, the anticipatory lead before the limb moves.
   *
   * The shift is solved once, on the posture so far at `at`: every primitive of
   * the act, so the limb another part holds out is counted. The part is a
   * `balance`-stage modifier on the root, named `trunk.counterbalance` and its
   * window's instants; its influence weighs the shift. It reports no defaults
   * and names no events.
   *
   * @param context The occurrence's context.
   * @param props The phases, the window and the instant of fullest extension.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `base` on `balance` when no place of
   *   the hips the search reaches brings the centre of mass inside the feet
   *   (fix: pitch the trunk less, hold the limbs nearer, or give the body a
   *   support or a step).
   * @todo Returns a stateful part; its body must prepare an
   *   `IAutoMovieMotionHumanPreparedPart` and return that.
   */
  export function counterbalance<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanTrunk.ICounterbalance<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    const { influence, variations } = led(
      context,
      props,
      props.phases.influence(props),
    );
    const at: number = props.phases.at(props.at);
    let back: number = 0;
    return part({
      modifiers: [
        {
          name: `trunk.counterbalance ${props.from}-${props.to}`,
          stage: "balance",
          channels: ["root"],
          influence,
          prepare: (prepare: IAutoMovieMotionHumanModifier.IPrepare): void => {
            back = humanTrunkPoseBalanced(context.body, prepare.before(at));
          },
          write: (
            write: IAutoMovieMotionHumanModifier.IWrite,
          ): IAutoMovieMotionHumanPosture =>
            placeHumanRoot(write.posture, {
              point: { x: 0, y: 0, z: -back },
              yaw: 0,
            }),
        },
      ],
      variations,
    });
  }
}

/*
 * The surface region each head point names.
 */
const HEAD_REGIONS: Readonly<
  Record<
    NonNullable<IAutoMovieMotionHumanEffectorHead["point"]>,
    AutoMovieHumanoidRegion
  >
> = {
  forehead: "forehead",
  crown: "crown",
  mouth: "mouth",
  chin: "chin",
  back: "headBack",
  templeLeft: "templeLeft",
  templeRight: "templeRight",
  cheekLeft: "cheekLeft",
  cheekRight: "cheekRight",
};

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
 * The same reach at a sample, on a read's budget, starting from the arrival's
 * solution: Godot's per-frame iterative IK runs four iterations to a millimetre
 * and, unless `deterministic`, keeps the last solved pose as its start (Godot
 * 7c97c297793ce4711679491d34693a5719a79ebe, `doc/classes/IterateIK3D.xml`,
 * lines 173-180). The arrival's solution is a key's, so a sample stays a
 * function of its own second.
 */
const HEAD_READ: IAutoMovieMotionChainFabrik = {
  type: "fabrik",
  iterations: 4,
  tolerance: AutoMovieEngineFilmTolerance.REFINEMENT,
};

/*
 * A head goal solved on a posture: the chain as placed, and the reach.
 */
interface ISolvedHead {
  start: IAutoMovieMotionHumanPosture;
  placed: IHumanChainPlaced;
  result: IAutoMovieMotionChain.IReachResult;
}

/*
 * How many intervals of a goal's hold `within` reads to bracket the second of
 * its largest need before Brent's method refines it: fine enough that a
 * reach's hold, under a second, is read every few frames at 24 fps.
 */
const GRID: number = 16;

/*
 * The time tolerance of that refinement, seconds: a millisecond, a quarter of
 * a 240 fps frame.
 */
const BRENT_SECONDS: number = 1e-3;

/*
 * The fields a part may carry; every other field is empty.
 */
interface IPartFields {
  primitives?: readonly IAutoMovieMotionHumanPrimitive[];
  modifiers?: readonly IAutoMovieMotionHumanModifier[];
  leans?: readonly IAutoMovieMotionHumanAuthoring.ILean[];
  defaults?: readonly IAutoMovieMotionHumanDefault.IUse[];
  variations?: readonly IAutoMovieMotionHumanVariation.IUse[];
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
 * A direction's azimuth from the facing, read as the command's target and
 * tracking say.
 */
interface IDirection {
  /*
   * Read what a frozen target or a heading needs, on the posture at the
   * window's opening.
   */
  prepare(
    opening: IAutoMovieMotionHumanPosture,
    before: IAutoMovieMotionHumanPrimitive.Reader,
  ): void;

  /*
   * The azimuth at a second, degrees about +Y from the posture's facing,
   * positive toward the performer's left.
   */
  azimuth(
    posture: IAutoMovieMotionHumanPosture,
    seconds: number,
    before?: IAutoMovieMotionHumanPrimitive.Reader,
  ): number;
}

/*
 * A crouch's posture at a share of its depth, with the write's resolution.
 */
type Lower = (
  posture: IAutoMovieMotionHumanPosture,
  seconds: number,
  resolution?: Parameters<IAutoMovieMotionHumanPrimitive["write"]>[3],
) => IAutoMovieMotionHumanPosture;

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
 * A part carrying the given writers and leans and nothing else.
 */
function part(fields: IPartFields): IAutoMovieMotionHumanAuthoring.IPart {
  return {
    primitives: fields.primitives ?? [],
    modifiers: fields.modifiers ?? [],
    events: [],
    claims: [],
    defaults: fields.defaults ?? [],
    leans: fields.leans ?? [],
    attachments: [],
    ...(fields.variations === undefined || fields.variations.length === 0
      ? {}
      : { variations: fields.variations }),
  };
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
    phases: { at(instant: string): number };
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
    Math.min(influence.from, props.phases.at(props.prepares) - lead.posture),
  );
  return {
    influence: {
      ...influence,
      from: opens,
      rise: influence.from + influence.rise - opens,
    },
    // The posture lead's reading, which `anticipation` lists before the gaze's.
    variations: lead.uses.slice(0, 1),
  };
}

/*
 * A numeric default's value for this occurrence, its use recorded.
 */
function defaulted(
  context: IAutoMovieMotionHumanActionContext,
  key: IAutoMovieMotionHumanDefault.Key,
  uses: IAutoMovieMotionHumanDefault.IUse[],
): number {
  const numbered: IAutoMovieMotionHumanDefault.INumbered =
    AutoMovieMotionHumanDefaults.number(context, { key });
  uses.push(numbered.use);
  return numbered.value;
}

/*
 * A stated lean's primitive: the direction and angle shared as the share says,
 * then the hips' travel and the root lowered onto the planted legs.
 */
function stated(
  context: IAutoMovieMotionHumanActionContext,
  props: IStated,
): IAutoMovieMotionHumanPrimitive {
  const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
  const influence: IAutoMovieMotionInfluence = props.influence;
  const direction: IDirection = prepareDirection(
    context,
    props.toward.type === "target" ? props.toward : undefined,
    influence.from,
    props.toward.type === "heading" ? props.toward.azimuth : 0,
  );
  let pivot: IAutoMovieVector3 | undefined;
  return {
    channels:
      props.share !== "hips" &&
      props.share !== "ankles" &&
      props.weights.cervical > 0
        ? ["root", "trunk", "head"]
        : ["root", "trunk"],
    from: influence.from,
    to: influence.to,
    prepare: (before: IAutoMovieMotionHumanPrimitive.Reader): void => {
      const opening: IAutoMovieMotionHumanPosture = before(influence.from);
      direction.prepare(opening, before);
      // A tip about the ankles turns about the feet where the posture at the
      // window's opening plants them, so a lean after a step tips about the
      // feet that step left.
      if (props.share === "ankles") pivot = ankles(context, opening);
      admit(
        body,
        opening,
        props,
        direction.azimuth(opening, influence.from, before),
      );
    },
    write: (
      posture: IAutoMovieMotionHumanPosture,
      seconds: number,
      before?: IAutoMovieMotionHumanPrimitive.Reader,
      resolution?: Parameters<IAutoMovieMotionHumanPrimitive["write"]>[3],
    ): IAutoMovieMotionHumanPosture => {
      const weight: number = AutoMovieEngineMotionStack.weight(
        influence,
        seconds,
      );
      if (weight === 0) return posture;
      const azimuth: number =
        (direction.azimuth(posture, seconds, before) * Math.PI) / 180;
      const angle: number = props.angle * weight;
      const forward: number = angle * Math.cos(azimuth);
      const side: number = angle * Math.sin(azimuth);
      const travel: number = props.shift * weight;
      if (props.share === "ankles")
        return humanTrunkPoseAbout(
          posture,
          (pivot ??= ankles(context, before?.(influence.from) ?? posture)),
          { pitch: forward, roll: -side },
        );
      return humanTrunkPoseSettle(
        body,
        shared(body, posture, props, forward, side),
        {
          x: travel * Math.sin(azimuth),
          y: 0,
          z: travel * Math.cos(azimuth),
        },
        undefined,
        resolution,
      );
    },
  };
}

/*
 * The planted ankles' midpoint on a posture, world metres: each leg's goal,
 * which places its ankle, or the entry's plant for a leg the posture leaves
 * to the base.
 */
function ankles(
  context: IAutoMovieMotionHumanActionContext,
  posture: IAutoMovieMotionHumanPosture,
): IAutoMovieVector3 {
  const left: IAutoMovieVector3 =
    posture.limbs.leftLeg?.point ?? context.entry.feet.left.ankle;
  const right: IAutoMovieVector3 =
    posture.limbs.rightLeg?.point ?? context.entry.feet.right.ankle;
  return AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.add(left, right),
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
function shared(
  body: IAutoMovieMotionHumanActionContext["body"],
  posture: IAutoMovieMotionHumanPosture,
  props: IStated,
  forward: number,
  side: number,
): IAutoMovieMotionHumanPosture {
  if (props.share === "hips")
    return humanTrunkPosePivot(body, posture, { pitch: forward, roll: -side });
  if (props.share === "spine")
    return humanTrunkPoseBend(body, posture, forward, side, props.weights);
  const pelvis: number = humanTrunkPosePelvisPitch(
    forward,
    humanTrunkPosePelvisRoom(body, posture),
  );
  return humanTrunkPosePivot(
    body,
    humanTrunkPoseBend(body, posture, forward - pelvis, 0, props.weights),
    { pitch: pelvis, roll: -side },
  );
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
    if (Math.abs(cosine) > 0)
      for (const side of ["left", "right"] as const) {
        const range: IAutoMovieMotionHumanLimits.IRange | undefined =
          props.ankle[side];
        if (range === undefined) continue;
        const now: number = opening.joints[`${side}Foot`]?.[0] ?? 0;
        const room: number =
          cosine > 0 ? range.maximum - now : now - range.minimum;
        largest = Math.min(largest, Math.max(0, room) / Math.abs(cosine));
      }
  } else if (props.share === "spine") {
    if (Math.abs(cosine) > 0)
      largest = Math.min(
        largest,
        humanTrunkPoseBendRoom(
          body,
          opening,
          0,
          Math.sign(cosine),
          props.weights,
        ) / Math.abs(cosine),
      );
    if (Math.abs(sine) > 0)
      largest = Math.min(
        largest,
        humanTrunkPoseBendRoom(
          body,
          opening,
          1,
          Math.sign(sine),
          props.weights,
        ) / Math.abs(sine),
      );
  } else if (cosine > 0) {
    const pelvis: number = humanTrunkPosePelvisRoom(body, opening);
    if (props.share === "hips") largest = pelvis / cosine;
    else {
      // The rhythm gives the pelvis 0.64 of a forward lean up to its room
      // and the spine the rest: the spine fills first while the pelvis's
      // share fits its room, and takes everything beyond the room after.
      const spine: number = humanTrunkPoseBendRoom(
        body,
        opening,
        0,
        1,
        props.weights,
      );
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

/*
 * A direction's reader: a fixed azimuth from the facing at the window's
 * opening, or the horizontal direction from the hips to a target's origin,
 * frozen at the opening or read at every second.
 */
function prepareDirection(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionHumanTrunkTarget | undefined,
  opening: number,
  heading: number = 0,
): IDirection {
  const sign: number = target?.away === true ? -1 : 1;
  const live: boolean = target?.track === "live";
  let facing: number | undefined;
  let frozen: IAutoMovieVector3 | undefined;
  function toward(
    posture: IAutoMovieMotionHumanPosture,
    seconds: number,
    before?: IAutoMovieMotionHumanPrimitive.Reader,
  ): IAutoMovieVector3 {
    const frame: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(
      context,
      { target: target!.target, seconds, before },
    );
    return AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.subtract(frame.position, hips(context, posture)),
      sign,
    );
  }
  function azimuthOf(
    posture: IAutoMovieMotionHumanPosture,
    world: IAutoMovieVector3,
  ): number {
    const local: IAutoMovieVector3 = HumanFrame.local(
      { origin: { x: 0, y: 0, z: 0 }, yaw: posture.yaw },
      world,
    );
    return (Math.atan2(local.x, local.z) * 180) / Math.PI;
  }
  return {
    prepare: (
      posture: IAutoMovieMotionHumanPosture,
      before: IAutoMovieMotionHumanPrimitive.Reader,
    ): void => {
      facing = posture.yaw;
      if (target !== undefined && !live)
        frozen = toward(posture, opening, before);
    },
    azimuth: (
      posture: IAutoMovieMotionHumanPosture,
      seconds: number,
      before?: IAutoMovieMotionHumanPrimitive.Reader,
    ): number => {
      if (target === undefined)
        return (facing ?? posture.yaw) + heading - posture.yaw;
      return azimuthOf(
        posture,
        live || frozen === undefined
          ? toward(posture, seconds, before)
          : frozen,
      );
    },
  };
}

/*
 * The hips' world point on a posture: the root plus the rest hips turned by
 * the posture's heading.
 */
function hips(
  context: IAutoMovieMotionHumanActionContext,
  posture: IAutoMovieMotionHumanPosture,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    posture.root,
    AutoMovieEngineQuaternion.rotateVector(
      humanPostureHeading(posture),
      context.body.rest.get("hips")!,
    ),
  );
}

/*
 * The last second whose goal a lean reads (`ILean.read`): `until` when absent,
 * `to` when that is absent too.
 */
function readOf(lean: IAutoMovieMotionHumanAuthoring.ILean): number {
  return lean.read ?? lean.until ?? lean.to;
}

/*
 * A goal's held weight at a second: 0 at its `from`, minimum-jerk to 1 at
 * `at`, 1 until `until` (`to` when absent), back to 0 at `to`.
 */
function held(
  lean: IAutoMovieMotionHumanAuthoring.ILean,
  seconds: number,
): number {
  const until: number = lean.until ?? lean.to;
  return AutoMovieEngineMotionStack.weight(
    {
      from: lean.from,
      to: lean.to,
      rise: lean.at - lean.from,
      fall: lean.to - until,
      peak: 1,
    },
    seconds,
  );
}

interface IWithinHeld {
  side: AutoMovieHumanSide;
  read: HumanReachTrajectoryRead;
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
function wrist(
  context: IAutoMovieMotionHumanActionContext,
  lean: IAutoMovieMotionHumanAuthoring.ILean,
  reach: number,
  before: IAutoMovieMotionHumanPrimitive.Reader,
  seconds: number,
  held?: IWithinHeld,
): IHumanTrunkPoseWrist {
  const effector: IAutoMovieMotionHumanEffectorGoal["effector"] =
    lean.goal.effector;
  const frame: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(
    context,
    { target: lean.goal.target, seconds, before },
  );
  return {
    side: held?.side ?? (effector.type === "hand" ? effector.side : "right"),
    ...(effector.type === "head"
      ? {
          from: headPoint(
            context,
            before(seconds),
            effector.point ?? "forehead",
          ),
        }
      : {}),
    ...(lean.goal.approach === undefined
      ? {}
      : {
          approach: AutoMovieEngineQuaternion.rotateVector(
            frame.rotation,
            lean.goal.approach,
          ),
        }),
    point:
      held?.read(before(seconds), seconds).point ??
      (lean.goal.offset === undefined
        ? frame.position
        : AutoMovieEngineVector3.add(
            frame.position,
            AutoMovieEngineQuaternion.rotateVector(
              frame.rotation,
              lean.goal.offset.position,
            ),
          )),
    rotation: frame.rotation,
    reach,
  };
}

/*
 * A head point's world place on a posture: the body's surface region of that
 * name on its bone, read by forward kinematics of the posture's set joints
 * (the head rides the trunk, whatever the limb goals do).
 */
function headPoint(
  context: IAutoMovieMotionHumanActionContext,
  posture: IAutoMovieMotionHumanPosture,
  point: NonNullable<IAutoMovieMotionHumanEffectorHead["point"]>,
): IAutoMovieVector3 {
  const region: IAutoMovieHumanoidSurfaces.IFrame =
    context.body.surfaces.regions[HEAD_REGIONS[point]];
  const bone: IAutoMovieResolvedBone = poseBones(
    context.body,
    authoredHumanTrunkPose(context.body, posture, posture.joints),
    undefined,
    new Set<AutoMovieHumanoidBone>([region.bone]),
  ).get(region.bone)!;
  return AutoMovieEngineVector3.add(
    bone.worldPosition,
    AutoMovieEngineQuaternion.rotateVector(bone.worldRotation, region.point),
  );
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

/*
 * The least hinge that keeps one hand goal within its reach at a second of its
 * hold, on the posture so far there, at most the hip flexion the legs leave.
 */
function needed(
  context: IAutoMovieMotionHumanActionContext,
  lean: IAutoMovieMotionHumanAuthoring.ILean,
  reach: number,
  before: IAutoMovieMotionHumanPrimitive.Reader,
  seconds: number,
  held?: IWithinHeld,
): number {
  const posture: IAutoMovieMotionHumanPosture = before(seconds);
  return Math.min(
    humanTrunkPoseHingeNeeded(
      context.body,
      posture,
      wrist(context, lean, reach, before, seconds, held),
    ),
    humanTrunkPoseHingeRoom(context.body, posture),
  );
}

/*
 * Refuse a hand goal no hinge within the hips' flexion keeps within reach at
 * some second it is read, `at` to `read`; past `read` the lean keeps the hinge
 * read there. The hinge the goal needs is read on a grid of `GRID` intervals
 * over those seconds; the grid's largest is refined by Brent's method between
 * its neighbours, so a peak between grid seconds is found, and the second of
 * the largest need is judged by the hinge's own refusal.
 */
function admitWithin(
  context: IAutoMovieMotionHumanActionContext,
  lean: IAutoMovieMotionHumanAuthoring.ILean,
  reach: number,
  before: IAutoMovieMotionHumanPrimitive.Reader,
  field: string,
  held?: IWithinHeld,
): void {
  const until: number = readOf(lean);
  function need(seconds: number): number {
    return humanTrunkPoseHingeNeeded(
      context.body,
      before(seconds),
      wrist(context, lean, reach, before, seconds, held),
    );
  }
  function judge(seconds: number): void {
    humanTrunkPoseHingeWithin(
      context.body,
      before(seconds),
      [wrist(context, lean, reach, before, seconds, held)],
      context.subject,
      field,
    );
  }
  if (until <= lean.at) {
    judge(lean.at);
    return;
  }
  const step: number = (until - lean.at) / GRID;
  let worst: number = 0;
  let most: number = -Infinity;
  for (let i: number = 0; i <= GRID; ++i) {
    const value: number = need(lean.at + i * step);
    if (value > most) {
      most = value;
      worst = i;
    }
  }
  // A grid second no turn reaches is refused there; otherwise the peak is
  // refined between the grid's neighbours of its largest.
  if (most === Infinity) {
    judge(lean.at + worst * step);
    return;
  }
  const found: ReturnType<typeof minimizeHumanBrent> = minimizeHumanBrent(
    (seconds: number): number => -need(seconds),
    lean.at + Math.max(0, worst - 1) * step,
    lean.at + Math.min(GRID, worst + 1) * step,
    BRENT_SECONDS,
  );
  judge(-found.value > most ? found.at : lean.at + worst * step);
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
  // The elbow's flexion φ leaves the shoulder and wrist sqrt(u² + f² +
  // 2uf cos φ) apart: the whole arm at φ = 0.
  const flexion: number = (margin.least * Math.PI) / 180;
  return Math.sqrt(
    upper * upper + fore * fore + 2 * upper * fore * Math.cos(flexion),
  );
}
