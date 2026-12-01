import {
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidSocket,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionEvent,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanEffectorFoot,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanLimits,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanReachGoalStage,
  IAutoMovieMotionHumanStep,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionPropLaunch,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import { humanArmAnglesAngles } from "../compose/internal/AutoMovieMotionHumanArmAngles";
import { humanArmCarryCarried } from "../compose/internal/AutoMovieMotionHumanArmCarry";
import { humanArmPlannedTogether } from "../compose/internal/AutoMovieMotionHumanArmPlanned";
import { trajectoryArmGoal } from "../compose/internal/trajectoryArmGoal";
import { HUMAN_ARM_PLANNED_PEAK } from "../compose/internal/AutoMovieMotionHumanArmPlannedData";
import { prepareHumanHandFingerWriter } from "../compose/internal/AutoMovieMotionHumanHand";
import { checkHumanReach } from "../compose/internal/AutoMovieMotionHumanReach";
import { prepareHumanAimTrack } from "../compose/prepared/prepareHumanAimTrack";
import { prepareHumanJointTrack } from "../compose/prepared/prepareHumanJointTrack";
import { prepareHumanLimbTrack } from "../compose/prepared/prepareHumanLimbTrack";
import { prepareHumanPart } from "../compose/prepared/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { HumanFrame } from "../posture/internal/HumanFrame";
import { HumanHand } from "../posture/internal/HumanHand";
import { HumanHandShape } from "../posture/internal/HumanHandShape";
import { poseBones } from "../posture/internal/poseBones";
import { AutoMovieMotionHumanBend } from "./AutoMovieMotionHumanBend";
import { AutoMovieMotionHumanDefaults } from "./AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanFoot } from "./AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanFrame } from "./AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanLimits } from "./AutoMovieMotionHumanLimits";
import { AutoMovieMotionHumanStep } from "./AutoMovieMotionHumanStep";
import { AutoMovieMotionHumanTrunk } from "./AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanVariation } from "./AutoMovieMotionHumanVariation";
import { humanLimbBeneath } from "./internal/humanLimbBeneath";
import { humanNaturalBend } from "./internal/humanNaturalBend";
import { pendingAuthoringMember } from "./internal/pendingAuthoringMember";
import { humanTrunkPoseTip } from "../compose/internal/HumanTrunkPose";
import { humanTrunkReachLower } from "../compose/internal/HumanTrunkReach";
import { humanClearanceSubjectsKeeper } from "../compose/internal/motionHumanClearanceSubjects";
import type { HumanReachTrajectoryRead } from "../compose/internal/HumanReachTrajectoryRead";
import type { IHumanReachTrajectoryGoal } from "../compose/internal/IHumanReachTrajectoryGoal";
import type { IHumanReachTrajectoryHold } from "../compose/internal/IHumanReachTrajectoryHold";
import {
  humanReachTrajectory,
  humanReachTrajectoryArm,
  humanReachTrajectoryLeg,
  humanReachTrajectoryLive,
  humanReachTrajectoryOwn,
  humanReachTrajectoryPartner,
  humanReachTrajectoryTracked,
} from "../compose/internal/motionHumanReachTrajectory";
import {
  humanReachVariationAimed,
  humanReachVariationScatter,
} from "../compose/internal/motionHumanReachVariation";
import type { IHumanStrokeStroked } from "../compose/internal/IHumanStrokeStroked";
import { humanStrokeArm } from "../compose/internal/motionHumanStroke";
import type { IHumanTraceTimed } from "../compose/internal/IHumanTraceTimed";
import {
  humanTraceContacts,
  humanTraceExtremes,
  humanTracePlace,
  humanTraceSurfaces,
  humanTraceTimed,
} from "../compose/internal/motionHumanTrace";

/**
 * Moves a limb through goals, strokes and paths as one planned trajectory,
 * strikes at speed, redirects a reach, and measures a target against a limb's
 * reach.
 *
 * A goal stage is read as the end joint's goal at every second: the target
 * frame read live (a performer, the performer's own body) or once at the
 * stage's arrival (anything else), composed with the goal's offset, opposed to
 * the effector for a contact, with the hand surface, the held prop's point or
 * the sole point laid on it. Consecutive stages are joined by the minimum-jerk
 * blend of their goals (Flash and Hogan 1985), so the end joint arrives at and
 * leaves every held goal at rest and the rate matches at every join; a
 * `setback` and a `retreat` add a straight stretch along the approach before
 * the arrival and after the leave, timed as a daily reach at its peak speed
 * covers that stretch. An arm's whole trajectory, from its entry angles through the
 * stages and back, is planned as one smooth trajectory that keeps the arm clear
 * of the body. The middle joint bends to the side its `elbow` or `knee` asks;
 * an elbow left unnamed takes the place of least strain.
 *
 * Variation: each aimed move into a goal progresses as the performer's
 * submovements toward it (Meyer et al. 1988;
 * `AutoMovieMotionHumanVariation.submovements`, keyed `reach.<effector>`, the
 * goal's width its positional tolerance along the move, else the default
 * `contact.point` ball), and a goal with a positional tolerance takes an
 * instance draw of the performer's endpoint scatter along the move
 * (`AutoMovieMotionHumanVariation.accuracy`), its spread shrunk to fit inside
 * that tolerance (`AutoMovieMotionHumanVariation.offset`). A goal stage marked
 * `touch` draws no scatter: it is met exactly at its instant, the arm planner
 * holding the site there to the touch's precision
 * (`IAutoMovieHumanLimbGoal.touch`), so two hands that meet at one shared
 * contact meet each other. Every goal is judged on its nominal place, so no
 * refusal depends on the seed, and the part reports each reading in
 * `variations`.
 *
 * A goal beyond the limb within its margin climbs the `recourse` ladder, each
 * rung tried in order where it can close the gap; a lean is not claimed here
 * but listed in the part's `leans` for `AutoMovieMotionHumanAuthoring.act` to
 * solve once. A goal on the performer's own body moves with the posture the act
 * gives it, so it climbs no ladder: the arm's planner judges it on the posture
 * beneath it.
 *
 * Use `arm` or `both` for any hand or arm movement to a place, `leg` for a foot
 * or knee placed off the ground, `strike` for a blow at speed and `measure` to
 * time or admit a reach before planning it. A hand that holds an object takes
 * its grip from `AutoMovieMotionHumanGrip` and keeps it with
 * `AutoMovieMotionHumanCustody`; a foot that bears weight is planted with
 * `AutoMovieMotionHumanFoot`; a hand shape alone, with no arm movement, is
 * `AutoMovieMotionHumanHand`.
 *
 * The example lays the right palm flat on a tabletop point for a second and
 * returns the arm to rest, leaning the trunk if the point is beyond the arm.
 *
 * @example
 *   const target: IAutoMovieMotionFrameTarget = {
 *     type: "world",
 *     transform: {
 *       position: { x: 0.1, y: 0.75, z: 0.45 },
 *       rotation: { x: 0, y: 0, z: 0, w: 1 },
 *     },
 *   };
 *   const phases = AutoMovieMotionHumanPhases.of(context, {
 *     approach: {
 *       type: "transport",
 *       reach: AutoMovieMotionHumanReach.measure(context, {
 *         limb: "rightArm",
 *         side: "right",
 *         target,
 *         seconds: 0,
 *       }).travel,
 *     },
 *     hold: 1,
 *   });
 *   const palm = AutoMovieMotionHumanReach.arm(context, {
 *     phases,
 *     side: "right",
 *     stages: [
 *       {
 *         type: "goal",
 *         goal: {
 *           effector: { type: "hand", side: "right", surface: "palm" },
 *           target,
 *           align: "contact",
 *         },
 *         at: "contact",
 *         until: "release",
 *       },
 *     ],
 *     from: "start",
 *     back: "end",
 *     recourse: ["lean"],
 *   });
 */
export namespace AutoMovieMotionHumanReach {
  /**
   * Plan a law's own arm goal as one admitted trajectory of the arm: the reach from
   * its rest to the goal, the hold on the goal, and the return.
   *
   * Use it for a plan whose posture writes an arm goal that moves or turns at
   * every second, such as a hand riding a board's rail: fitted second by
   * second alone, two nearly tied arm solutions can trade places between
   * frames and the arm pops, and nothing admits the arm against the body. Here
   * the plan's goal is read at the span's instants and the arm is laid once:
   * the reach from `rest` to the goal at `span.ready`, the hold on the plan's
   * goal to `span.relax`, the return by `span.end`, admitted against the
   * body's colliders and the arm's speed limits or optimised clear. For a goal
   * on a frame target, compose `arm` instead, which plans the same trajectory from
   * the target.
   *
   * Inputs: `plan`, the law's plan, whose posture writes the arm's goal at
   * every second the trajectory reads; `side`, the arm; `span`, the trajectory's
   * instants, seconds since the plan's start; `rest`, the arm's angles the
   * trajectory leaves from, the arm as the action is entered when absent;
   * `transports`, later trajectories of the same arm, each leaving from where the
   * one before ends, none when absent; `after`, what the arm does after its
   * span, the plan's goal again (`goal`, the default) or the angles its trajectory
   * ended with (`angles`), carried by the body, for a hand holding what it
   * lifted while the body straightens.
   *
   * Result: the plan, its posture with the arm's trajectory in place of the arm's
   * goal; the plan's body, other limbs, digits, events, contacts and holds are
   * its own. Skill and seed change nothing here.
   *
   * Modeled on MoveIt `computeCartesianPath`, which plans one admitted path through a goal's waypoints.
   *
   * @param context The action's context.
   * @param props The plan, the arm, its span and its rest.
   * @returns The plan with the arm traced.
   * @throws {AutoMovieMotionHumanRefusal} `reach` (axis `region`) when no
   *   trajectory of the arm holds the goal with the body clear, and `reach` (axis
   *   `duration`) when the trajectory moves faster than the arm's pace allows; give
   *   the goal a place the arm reaches with the body clear, or more time.
   */
  export function trajectory(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanReach.ITracedGoal,
  ): IAutoMovieMotionHumanActionPlan {
    return trajectoryArmGoal({
      context,
      plan: props.plan,
      side: props.side,
      span: props.span,
      ...(props.rest === undefined ? {} : { rest: props.rest }),
      ...(props.transports === undefined
        ? {}
        : { transports: props.transports }),
      ...(props.after === undefined ? {} : { after: props.after }),
    });
  }

  /**
   * Bring both hands together on one site in front of the body: palms together,
   * fingertips together or a clasp.
   *
   * Use it for prayer, a bow's greeting or folded hands held out. Use `both` when
   * each hand has its own goal, and `AutoMovieMotionHumanMeeting.share` for hands
   * of two people.
   *
   * Both effectors lie exactly on the site from `at.contact` to `at.release`, and
   * each elbow takes its natural pole.
   *
   * Result: both arms and hands, a contact window between the hands from
   * `at.contact`, and the events `contact` and `release`. It reports the defaults
   * `contact.touch` and `reach.margin`.
   *
   * Skill sets the arms' smoothness, not the site. The seed changes nothing.
   *
   * Modeled on Unity Animation Rigging's Two Bone IK Constraint, with one shared
   * target for two arms.
   *
   * @param context The occurrence's context.
   * @param props The phases, instants, site and contact.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `reach` (axis `site`) for a site either
   *   arm cannot reach with the body clear: bring it nearer the chest.
   *   `parameter` (axis `at`) for a release not after the contact: order them.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function meet<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanReach.IMeet<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return pendingAuthoringMember(
      "AutoMovieMotionHumanReach.meet",
      [context, props],
    );
  }

  /**
   * Bring a hand, or what it holds, to the face: a touch, a cover, a wipe, a
   * drink from a vessel, or a phone to the ear.
   *
   * Use it for anything at the head. Call it once per hand when both hands act.
   * Use `arm` for a hand on the body below the head, and `overHead` for a worn
   * prop.
   *
   * The head turns toward the hand as the arm rises, and the elbow takes a pole
   * placed on the body. With `prop` its site lies on the region: a vessel's rim
   * on the lips, a phone's receiver on the ear.
   *
   * Result: the arm, the hand and the head, a contact window at the region from
   * `at` to `until`, and an event at `at`. It reports the defaults
   * `contact.touch` and `reach.margin`.
   *
   * Skill sets the arm's smoothness. The seed changes nothing.
   *
   * Modeled on Godot `LookAtModifier3D` (`scene/3d/look_at_modifier_3d.h` at
   * 7c97c297793ce4711679491d34693a5719a79ebe) for the shared head turn.
   *
   * @param context The occurrence's context.
   * @param props The phases, instants, hand, region, contact and held prop.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `reach` (axis `region`) for a region
   *   the hand cannot reach: change the region or the posture before it.
   *   `affordance` (axis `prop`) for a prop the hand does not hold, or one whose
   *   contact needs a site it lacks: take it or name another.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function face<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanReach.IFace<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return pendingAuthoringMember(
      "AutoMovieMotionHumanReach.face",
      [context, props],
    );
  }

  /**
   * Thread a limb or the head through a garment's opening that a hand holds. It
   * puts an arm into a sleeve, a hand into a glove, a foot into a sock, a leg
   * into trousers or a head into a collar. `off` draws it back out.
   *
   * Use it for one opening, and call it once per opening. Use `overHead` for a
   * rigid worn prop, and `AutoMovieMotionHumanHand.fasten` for the buttons.
   *
   * The opening stays on the holding hand from the grip to the release. The limb
   * enters it along its axis at `at.opening` and is through at `at.clear`.
   *
   * Result: the threading limb and the holding arm, the grip's contact window,
   * and the events `opening` and `clear`. It reports the default `reach.margin`.
   *
   * Skill and seed change nothing here.
   *
   * Modeled on MoveIt `CartesianInterpolator::computeCartesianPath`
   * (`moveit_core/robot_state/include/moveit/robot_state/cartesian_interpolator.hpp`
   * at 5399d2990c1836fbb4ec9b77d08b9d6cb10b3a4b), in the opening's moving frame.
   *
   * @param context The occurrence's context.
   * @param props The phases, instants, limb, garment, opening and direction.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `affordance` (axis `opening`) for an
   *   opening the garment lacks, or one narrower than the limb: name one it has.
   *   `reach` (axis `opening`) for an opening the limb cannot reach: hold it
   *   nearer. `parameter` (axis `at`) for instants out of order: order them.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function thread<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanReach.IThread<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return pendingAuthoringMember(
      "AutoMovieMotionHumanReach.thread",
      [context, props],
    );
  }

  /**
   * Lift a worn prop over the head with both hands and set it on its wear site:
   * a pullover, a helmet or a hat. `off` lifts it away. With `partner`, it goes
   * on another performer's head.
   *
   * Use it for a prop that passes the head. Use
   * `AutoMovieMotionHumanCustody.place` for a prop laid elsewhere on a body, and
   * `thread` for sleeves.
   *
   * The prop's path stays clear of the head, and of both bodies with a partner.
   * It is above the head at `at.lifted` and on its site at `at.placed`.
   *
   * Result: both arms and hands, holds from the grip to `at.release`, the wear
   * from `at.placed`, and the events `lifted`, `placed` and `release`. It reports
   * the default `reach.margin`.
   *
   * Skill and seed change nothing here.
   *
   * Modeled on MoveIt `CartesianInterpolator::computeCartesianPath`
   * (`moveit_core/robot_state/include/moveit/robot_state/cartesian_interpolator.hpp`
   * at 5399d2990c1836fbb4ec9b77d08b9d6cb10b3a4b), with the head as an obstacle.
   *
   * @param context The occurrence's context.
   * @param props The phases, instants, prop, wear site, direction and partner.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `affordance` (axis `wear`) for a prop
   *   with no such site: name one it has. `parameter` (axis `at`) for instants
   *   out of order: order them. `participant` (axis `partner`) for an absent
   *   partner: add it. `reach` (axis `prop`) for a path the arms cannot hold: sit
   *   the partner lower or stand nearer.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function overHead<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanReach.IOverHead<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return pendingAuthoringMember(
      "AutoMovieMotionHumanReach.overHead",
      [context, props],
    );
  }

  /**
   * Wrap one or both arms around a partner's trunk, from the front or from
   * behind, and follow the partner while it moves.
   *
   * Use it for an embrace, a clinch or a carry from behind. Use `arm` for a hand
   * laid on a partner, and `AutoMovieMotionHumanMeeting.link` to walk joined.
   *
   * The forearms lie round the trunk at `height` from `at` to `until`, kept
   * `clearance` off it. With `hands` at `clasp` the hands close on one another.
   *
   * Result: the wrapping arms and hands, contact windows on the partner's trunk
   * from `at`, and an event at `at`. It reports the defaults `clearance.partner`
   * and `reach.margin`.
   *
   * Skill and seed change nothing here.
   *
   * Modeled on fcl `distance` (`include/fcl/narrowphase/distance.h` at
   * ae86ecde788086110f8a4cea54ae1949df8a21d3) for the arms' gap to the trunk.
   *
   * @param context The occurrence's context.
   * @param props The phases, instants, arms, partner, side, height and hands.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `participant` (axis `partner`) for an
   *   absent partner: add it. `reach` (axis `partner`) for a trunk the arms
   *   cannot close round: come nearer or pass `rest`. `parameter` (axis `hands`)
   *   for a clasp with one arm: give both sides.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function wrap<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanReach.IWrap<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return pendingAuthoringMember(
      "AutoMovieMotionHumanReach.wrap",
      [context, props],
    );
  }

  /**
   * Point at a target: the arm raised so the index finger's line passes through
   * the target, held, then relaxed.
   *
   * Use it for a target out of touch. Use `arm` with the `indexTip` surface to
   * touch one, and `AutoMovieMotionHumanLook` to look where the finger points.
   *
   * The arm is fitted once at each key on the body as the action is entered.
   * At `at.point` the wrist lies on the line from the shoulder to the target,
   * as far out as the elbow's `reach.margin` lets it, the hand turned so the
   * index finger runs along that line, and the elbow on its natural pole (Kim,
   * Li, Milutinović and Rosen 2012). The arm leaves its entry place the
   * minimum-jerk time a daily reach takes over the wrist's travel before
   * `at.point` (1.875 times the travel over a 0.55 m/s peak), or at the
   * action's start when that is later, and is back on it by `at.relax`, leaving
   * the line that long before; it holds the line to the action's end when
   * `relax` is absent. The hand turns about the wrist toward the target read
   * live at every second, so the index finger's line passes through a moving
   * target, and the fingers take the `point` shape by the same weight.
   *
   * Result: a limb track on the arm, an aim track on the hand and the index
   * finger's first phalanx toward the target, the finger joints of the `point`
   * shape, the target as a live input named `reach.point.<side>`, and the
   * events `point` and `relax` (the latter only with `at.relax`). It reports
   * the default `reach.margin`.
   *
   * Skill and seed change nothing here: the line is exact.
   *
   * Modeled on Godot `AimModifier3D` (`scene/3d/aim_modifier_3d.h` at
   * 7c97c297793ce4711679491d34693a5719a79ebe) for the hand's live aim.
   *
   * @param context The occurrence's context.
   * @param props The phases, instants, hand and target.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `reach` (axis `target`) for a target
   *   behind the shoulder's frontal plane, or one on the line from the head
   *   through the shoulder, where the elbow has no natural pole: turn toward
   *   it first. `parameter` (axis `at`) for a relax not after the point: order
   *   them. A key the arm cannot take refuses with the limb fit's kind, its
   *   axis under `keys[i]`.
   */
  export function point<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanReach.IPoint<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const at: number = props.phases.at(props.at.point);
    const relax: number | undefined =
      props.at.relax === undefined ? undefined : props.phases.at(props.at.relax);
    if (relax !== undefined && !(relax > at))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "at",
        value: { point: props.at.point, relax: props.at.relax },
        reason: `the arm relaxes at ${relax} s, not after it points at ${at} s`,
        fix: "name a relax instant after the point instant",
      });
    const side: AutoMovieHumanSide = props.side;
    const uses: IAutoMovieMotionHumanDefault.IUse[] = [];
    const pose: IAutoMoviePose = context.entry.pose;
    const posture: IAutoMovieMotionHumanPosture = context.entry.posture;
    const hand: AutoMovieHumanoidBone = `${side}Hand`;
    const finger: AutoMovieHumanoidBone = `${side}IndexProximal`;
    const bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
      poseBones(
        context.body,
        pose,
        undefined,
        new Set<AutoMovieHumanoidBone>([
          `${side}UpperArm`,
          `${side}LowerArm`,
          hand,
          finger,
          `${side}IndexIntermediate`,
        ]),
      );
    const shoulder: IAutoMovieVector3 = bones.get(`${side}UpperArm`)!.worldPosition;
    const target: IAutoMovieVector3 = AutoMovieMotionHumanFrame.at(context, {
      target: props.target,
      seconds: at,
    }).position;
    const floor: { origin: IAutoMovieVector3; yaw: number } = {
      origin: posture.root,
      yaw: posture.yaw,
    };
    if (HumanFrame.local(floor, target).z < HumanFrame.local(floor, shoulder).z)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "target",
        value: target,
        reason: `the target lies behind the ${side} shoulder's frontal plane, where the arm cannot aim`,
        fix: "turn the body toward the target first",
      });
    const direction: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(target, shoulder),
    );
    const wrist: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      shoulder,
      AutoMovieEngineVector3.scale(
        direction,
        marginReach(
          { type: "bend", least: defaulted(context, "reach.margin", uses) },
          context.body.measure.upperArm,
          context.body.measure.forearm,
        ),
      ),
    );
    const bend: IAutoMovieVector3 | null = humanNaturalBend(context, side, wrist);
    if (bend === null)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "target",
        value: target,
        reason: `the target lies on the line from the head through the ${side} shoulder, where the elbow has no natural pole`,
        fix: "turn the body toward the target first",
      });
    const entry: IAutoMovieResolvedBone = bones.get(hand)!;
    const rest: prepareHumanLimbTrack.IKey["goal"] = {
      point: entry.worldPosition,
      rotation: entry.worldRotation,
      bend: bones.get(`${side}LowerArm`)!.worldPosition,
    };
    const aimed: prepareHumanLimbTrack.IKey["goal"] = {
      point: wrist,
      // The hand turned so the index finger's rest line, wrist to knuckle,
      // runs along the line to the target.
      rotation: AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineKinematics.aimRotation(
          AutoMovieEngineVector3.subtract(
            bones.get(finger)!.worldPosition,
            entry.worldPosition,
          ),
          direction,
        ),
        entry.worldRotation,
      ),
      bend,
    };
    const lead: number = straight(
      AutoMovieEngineVector3.distance(entry.worldPosition, wrist),
    );
    const rise: number = Math.max(0, at - lead);
    const fall: number | undefined =
      relax === undefined ? undefined : Math.max(at, relax - lead);
    const end: number = relax ?? props.phases.duration;
    const keys: prepareHumanLimbTrack.IKey[] = [
      ...(rise < at ? [{ time: rise, goal: rest }] : []),
      { time: at, goal: aimed },
      ...(fall !== undefined && fall > at ? [{ time: fall, goal: aimed }] : []),
      ...(relax === undefined ? [] : [{ time: relax, goal: rest }]),
    ].map(
      (key: {
        time: number;
        goal: prepareHumanLimbTrack.IKey["goal"];
      }): prepareHumanLimbTrack.IKey => ({ type: "stop", pose, ...key }),
    );
    // The aim and the finger shape fade in over the rise and out over the
    // fall, each between two stops (a minimum-jerk ramp).
    const weight: AutoMovieEngineMotionKeyCurve.IKey[] = [
      ...(rise < at ? [{ time: rise, value: 0 }] : []),
      { time: at, value: 1 },
      ...(fall !== undefined && fall > at ? [{ time: fall, value: 1 }] : []),
      ...(relax === undefined ? [] : [{ time: relax, value: 0 }]),
    ].map(
      (key: { time: number; value: number }): AutoMovieEngineMotionKeyCurve.IKey => ({
        type: "stop",
        ...key,
      }),
    );
    const input: string = `reach.point.${side}`;
    const knuckle: IAutoMovieResolvedBone = bones.get(finger)!;
    const tracks: IAutoMovieMotionHumanPreparedTrack[] = [
      prepareHumanLimbTrack({
        from: rise,
        to: end,
        body: context.body,
        limb: `${side}Arm`,
        keys,
        command: "AutoMovieMotionHumanReach.point",
        ...(context.work === undefined ? {} : { work: context.work }),
      }),
      prepareHumanAimTrack({
        from: rise,
        to: end,
        weight,
        input,
        bones: [hand, finger],
        weights: [1, 1],
        // The first phalanx's own line, knuckle to middle joint, in its frame.
        axis: AutoMovieEngineVector3.normalize(
          AutoMovieEngineQuaternion.rotateVector(
            AutoMovieEngineQuaternion.inverse(knuckle.worldRotation),
            AutoMovieEngineVector3.subtract(
              bones.get(`${side}IndexIntermediate`)!.worldPosition,
              knuckle.worldPosition,
            ),
          ),
        ),
      }),
      ...Object.entries(HumanHandShape(side, "point")).map(
        ([bone, angles]): IAutoMovieMotionHumanPreparedTrack =>
          prepareHumanJointTrack({
            from: rise,
            to: end,
            weight,
            bone: bone as AutoMovieHumanoidBone,
            angles: [
              {
                type: "stop",
                time: at,
                value: { x: angles![0], y: angles![1], z: angles![2] },
              },
            ],
            blend: "replace",
          }),
      ),
    ];
    return prepareHumanPart({
      tracks,
      inputs: [{ name: input, target: props.target }],
      events: [
        { name: "point", share: at / props.phases.duration },
        ...(relax === undefined
          ? []
          : [{ name: "relax", share: relax / props.phases.duration }]),
      ],
      defaults: uses,
    });
  }

  /**
   * Read an arm's joint angles on a pose: the shoulder girdle, the shoulder,
   * the elbow and the wrist, clinical degrees.
   *
   * Use it to state a trajectory's `rest` from a pose a law knows, such as the
   * entry pose or a key pose it resolved (`AutoMovieMotionHumanPose.resolve`).
   * No refusal; skill and seed change nothing here.
   *
   * Modeled on Unity `HumanPoseHandler.GetHumanPose` for one arm.
   *
   * @param pose The pose.
   * @param side The arm.
   * @returns The arm's angles, clinical degrees.
   */
  export function angles(
    pose: IAutoMoviePose,
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanArmAngles.IAngles {
    return humanArmAnglesAngles(pose, side);
  }

  /**
   * An arm moved through its stages as one trajectory: goals reached and held,
   * strokes repeated, paths traced, then back to rest at `back`, or left at the
   * last stage when `back` is absent (a lift, a take).
   *
   * The arm leaves its entry angles at `from` and arrives at the first goal (or
   * the start of its setback) by the first stage's `at`; a stage without
   * `until` is left as soon as it is reached, the last one too when the arm
   * returns. The returned arm takes its entry angles again by `back`. A hand
   * `shape` is formed over the reach by the same weight as the arm and held to
   * the end. The part's primitive writes the arm from `from` to `back` (the
   * action's end when absent), and the hand's when a shape is named.
   *
   * With `keep`, the subjects are laid on every goal the arm's planner reads,
   * placed where the performance has them at that second: a performer's
   * segments among the bodies it clears, an entity's shapes and the scene's
   * obstacles among what no human body carries. The whole trajectory then keeps
   * the planner's gap plus the kept `clearance` from them, going around them
   * where the straight trajectory would pass through.
   *
   * A `trace` stage carries the effector along its path in the path's frame
   * from `at` to `until`: the path is laid out, timed and sized as
   * `AutoMovieMotionHumanTrace.along` lays out, times and sizes it (the
   * minimum-jerk path, timed time-optimally under `trace.velocity` and
   * `trace.acceleration` and stretched over the window, one size drawn per
   * pass), so it starts and ends at rest and joins the stages around it with
   * matched rates. The effector is held on the path's first point the way a
   * goal holds it and carries it along the path. `align` sets how it faces the
   * frame. When the trace inherits the preceding goal's effector, it also
   * inherits that goal's alignment unless `align` is stated. A trace with its
   * own effector defaults to `frame` alignment. With `contact`, a `bear` window
   * of no load opens on a site frame's entity over each stretch the path lies
   * on the surface. A trace with its own effector can be the first stage, so
   * the reach goes to the drawn path's start. Add a goal stage at
   * `AutoMovieMotionHumanTrace.start` when the act needs a separate arrival or
   * hold on the nominal path start.
   *
   * Refuses with `reach` (axis `stages[i].goal.target`) when a goal lies beyond
   * what the recourse allows, with `feasible` the reachable distance range from
   * the shoulder, and (axis `stages[i].path.points[k]`) for a traced point
   * beyond the arm's reach on the posture beneath the trace at the smallest or
   * the largest size a pass can be drawn at; with `parameter` (axis `stages`)
   * for an empty list or stages out of clock order, (axis `stages[i].until`)
   * for a trace window shorter than its path's time-optimal timing, (axis
   * `stages[i].effector`) for a trace with no effector named on it or on a goal
   * stage before it, and (axis `upright`) for an upright instant before the
   * last stage's leave; as `AutoMovieMotionHumanTrace.along` refuses a path's
   * points and a circle's radius; and with `participant` (axis `subjects`) for
   * a kept entity with no colliders the performance places. The planner refuses
   * a trajectory it cannot keep clear.
   *
   * @param context The occurrence's context.
   * @param props The phases, the arm, the stages, the bend, the recourse, the
   *   kept subjects and the instants.
   * @returns The part.
   * @todo Returns a stateful part; its body must prepare an
   *   `IAutoMovieMotionHumanPreparedPart` and return that.
   */
  export function arm<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanReach.IArm<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    return planArm(context, props, undefined);
  }

  /**
   * Both arms moved through their stages, in the order their goals depend on
   * each other: an arm whose goal lies on the other arm (a hand on the other
   * elbow) is fitted after that arm and rides it (`ICarry.on`). Where each
   * arm's goal lies on the other (crossed arms), the left is fitted first,
   * reading the right arm as the posture so far holds it, and the right rides
   * the left. Hands that meet (a goal on the other arm, or both goals on one
   * place of the body, such as clasped hands) are planned as one problem, so
   * each arm's path is traded off against the other's and they pass each other
   * clear; any other pair is planned beside, the arm whose hand arrives first
   * planned first and the other kept clear of where it is at each instant.
   *
   * Refuses as `arm` does for each arm (axes under `left.` and `right.`), and
   * with `parameter` (axis `left.side` or `right.side`) for an arm named on the
   * wrong side.
   *
   * @param context The occurrence's context.
   * @param props The two arms.
   * @returns The part, both arms' primitives and leans together.
   * @todo Returns a stateful part; its body must prepare an
   *   `IAutoMovieMotionHumanPreparedPart` and return that.
   */
  export function both<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanReach.IBoth<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    for (const side of ["left", "right"] as const)
      if (props[side].side !== side)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: `${side}.side`,
          value: props[side].side,
          feasible: { kind: "alternatives", values: [side] },
          reason: `the ${side} arm's props name the ${props[side].side} arm`,
          fix: `name the ${side} arm under ${side}`,
        });
    const leftRides: AutoMovieHumanoidBone | undefined = ridden(
      context,
      props.left,
      "right",
    );
    const rightRides: AutoMovieHumanoidBone | undefined = ridden(
      context,
      props.right,
      "left",
    );
    // Hands that meet (a goal on the other arm, or both on one place of the
    // body) trade their paths off against each other, so both are one
    // problem; any other pair is planned beside, the arm arriving first
    // planned first and the other clear of where it is at each instant.
    const group: IGroup = {
      kind:
        leftRides !== undefined ||
        rightRides !== undefined ||
        sharedPlace(props.left, props.right)
          ? "together"
          : "beside",
      plan: humanArmPlannedTogether(),
    };
    // The arm riding the other is fitted after it; on a cycle the left goes
    // first, reading the right as the posture so far holds it, and rides
    // nothing, so only the right rides the left.
    const left: IAutoMovieMotionHumanAuthoring.IPart = prefixed(
      "left.",
      (): IAutoMovieMotionHumanAuthoring.IPart =>
        planArm(
          context,
          props.left,
          leftRides !== undefined && rightRides !== undefined
            ? null
            : leftRides,
          group,
        ),
    );
    const right: IAutoMovieMotionHumanAuthoring.IPart = prefixed(
      "right.",
      (): IAutoMovieMotionHumanAuthoring.IPart =>
        planArm(context, props.right, rightRides, group),
    );
    return merge([left, right]);
  }

  /**
   * The hand less strained by a goal: each hand's elbow placed where it strains
   * least for the goal's wrist (`AutoMovieMotionHumanBend.solve`), and the hand
   * of the lesser strain chosen. Where neither hand reaches, the one with the
   * larger slack (`measure`); on an exact tie, the hand on the target's side of
   * the body's heading.
   *
   * Refuses as `arm` does: `parameter` (axis `goal.effector`) for an
   * effector no arm carries, and `affordance` (axis `goal.effector.prop`) for
   * a held prop no hand holds; give an arm effector or hold the prop first.
   * Skill and seed change nothing here.
   *
   * @param context The occurrence's context.
   * @param props The goal and the second.
   * @returns The side.
   */
  export function side(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanReach.ISide,
  ): AutoMovieHumanSide {
    const seconds: number = props.seconds ?? 0;
    const posture: IAutoMovieMotionHumanPosture = context.entry.posture;
    function strain(side: AutoMovieHumanSide): number {
      const goal: IAutoMovieHumanLimbGoal = humanReachTrajectoryArm(
        context,
        {
          side,
          goal: sided(props.goal, side),
          shape: "relaxed",
          opening: seconds,
          contact: seconds,
          back: 0,
          uses: [],
          variations: [],
        },
      )(posture, seconds);
      const request: Parameters<typeof AutoMovieMotionHumanBend.solve>[0] = {
        body: context.body,
        posture,
        side,
        point: goal.point,
        ...(goal.rotation === undefined ? {} : { rotation: goal.rotation }),
      };
      try {
        return AutoMovieMotionHumanBend.strain(
          request,
          AutoMovieMotionHumanBend.solve(request),
        );
      } catch {
        return Infinity;
      }
    }
    const left: number = strain("left");
    const right: number = strain("right");
    if (left < right) return "left";
    if (right < left) return "right";
    if (left === Infinity) {
      const target: IAutoMovieMotionFrameTarget = props.goal.target;
      const slack: Record<AutoMovieHumanSide, number> = {
        left: measure(context, {
          limb: "leftArm",
          side: "left",
          target,
          seconds,
        }).slack,
        right: measure(context, {
          limb: "rightArm",
          side: "right",
          target,
          seconds,
        }).slack,
      };
      if (slack.left !== slack.right)
        return slack.left > slack.right ? "left" : "right";
    }
    // The body's left is its heading's +X in the floor frame.
    const point: IAutoMovieVector3 = AutoMovieMotionHumanFrame.at(context, {
      target: props.goal.target,
      seconds,
    }).position;
    return HumanFrame.local({ origin: posture.root, yaw: posture.yaw }, point)
      .x >= 0
      ? "left"
      : "right";
  }

  /**
   * A leg moved through its stages (a kick, a step onto a rung, a knee to a
   * pad), planned as `arm` is, the knee bent as `knee` asks.
   *
   * The ankle leaves its place as the body is entered at `from`, reaches each
   * stage's goal at its `at` and leaves it at its `until`, and is back on its
   * entry place by `back`. The leg is one limb track keyed at those instants,
   * each key a stop, so every segment between them is the minimum-jerk quintic
   * (Flash and Hogan 1985); it is fitted once at each key on the body as the
   * action is entered, with no trajectory planner: a leg's trajectory crosses
   * no body of its own the way an arm's does. A stroke or a trace stage is
   * keyed at its window's ends.
   *
   * Result: the limb track, the stages' events and their contact windows, and
   * the defaults and skill ranges the stages read.
   *
   * Refuses as `arm` does, with `parameter` (axis `knee`) for a bend other than
   * a pole (the presets and rules place an elbow), and with `base` (axis
   * `side`) when that leg bears the body's only support. A key the leg cannot
   * take refuses with the limb fit's kind, its axis under `keys[i]`.
   *
   * @param context The occurrence's context.
   * @param props The phases, the leg, the stages, the bend and the instants.
   * @returns The part.
   */
  export function leg<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanReach.ILeg<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const foot: string = `${props.side}Foot`;
    if (
      context.entry.supports.length !== 0 &&
      context.entry.supports.every(
        (support: { part: string }): boolean => support.part === foot,
      )
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "base",
        axis: "side",
        value: props.side,
        reason: `the ${props.side} leg bears the body's only support, so it cannot leave it to reach`,
        fix: "shift the weight onto another support first, or reach with the other leg",
      });
    const uses: IAutoMovieMotionHumanDefault.IUse[] = [];
    const variations: IAutoMovieMotionHumanVariation.IUse[] = [];
    const trajectory: ITrajectory = stages(
      context,
      props,
      props.side,
      "leg",
      "relaxed",
      context.entry.feet[props.side].ankle,
      uses,
      variations,
      (goal) =>
        humanReachTrajectoryLeg(context, {
          ...goal,
          ...(props.knee === undefined ? {} : { bend: props.knee }),
        }),
    );
    return prepareHumanPart({
      tracks: [
        keyedLimb(context, {
          limb: `${props.side}Leg`,
          side: props.side,
          trajectory,
          duration: props.phases.duration,
          command: "AutoMovieMotionHumanReach.leg",
        }),
      ],
      events: shared(trajectory, props.phases.duration),
      contacts: trajectory.contacts ?? [],
      defaults: uses,
      variations,
    });
  }

  /**
   * A strike: a goal met at a speed along `through` (a boundary velocity at
   * contact, Putnam 1993), followed through past the contact, the contact event
   * at the decisive instant.
   *
   * The limb leaves its entry placement at `from` for a wind-up point behind
   * the contact along `through`, then the effector runs the line through the
   * contact with its speed rising as a minimum-jerk profile from rest to the
   * contact speed, exactly at the contact point at `at`, and falling the same
   * way to rest `follow` metres past it, and the limb is back by `to`. The
   * acceleration takes the shorter of half the time from `from` to `at` and the
   * time the effector's travel to the target allows at that speed, so the
   * wind-up lies `speed` times half that time behind the contact. The limb's
   * three channels are recruited proximal to distal as the performer's skill
   * recruits a chain (`AutoMovieMotionHumanVariation.coordination`; Putnam
   * 1993: frozen distal segments for a novice, released ones for an elite): the
   * effector's path takes the first channel's gain of its rise and leaves rest
   * at its onset, within half its way to the wind-up; the middle joint swivels
   * from `windup.bend` toward the contact's bend from the second channel's
   * onset by its gain's share of that excursion; the end turns from
   * `windup.rotation` toward the goal's attitude from the third channel's onset
   * by its gain's share, the effector point kept on the path. Without a
   * `windup`, the bend and the attitude stay the contact's, and only the path's
   * gain applies. The contact's instant and speed stay as given; the pelvis and
   * the trunk are Trunk's. With `impact`, the strike lands past its peak as
   * measured strikes do: the effector runs one minimum-jerk unit whose speed
   * peaks at `speed / impact` before the contact and has fallen to `speed` at
   * it, the unit's rest of the way being the follow-through, so the unit's
   * length and time follow from the follow-through and the share alone. With a
   * `release` drive, the speed is that prop's launch speed at `at`.
   *
   * The limb is one limb track keyed where these laws place it: at rest on its
   * entry place at `from` and at the path's onset, at rest on the wind-up, on
   * the contact point at `at`, which it passes through, at rest at the
   * follow-through's end and back on its entry place at `to`, each read on the
   * body as the action is entered and fitted there once. Between two rests a
   * segment is the minimum-jerk quintic (Flash and Hogan 1985); the contact's
   * tangent is the monotone modified Akima one of its neighbours. The part
   * emits `contact` at `at`.
   *
   * Refuses as `arm` does, with `parameter` (axis `drive.speed`) for a stated
   * speed that is not positive; (axis `follow`) for a follow-through that does
   * not end before `to`, or is not positive with an `impact`; (axis `impact`)
   * for a share outside (0, 1]; (axis `from`) for instants out of order or a
   * run toward the contact that would start before `from`; and with
   * `affordance` (axis `drive`) for a released prop with no launch at `at`.
   *
   * @param context The occurrence's context.
   * @param props The phases, the limb, the goal, the speed, the direction, the
   *   follow-through and the instants.
   * @returns The part.
   */
  export function strike<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanReach.IStrike<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const from: number = props.phases.at(props.from);
    const at: number = props.phases.at(props.at);
    const to: number = props.phases.at(props.to);
    if (!(from < at && at < to))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "from",
        value: `${props.from} ${props.at} ${props.to}`,
        reason: `a strike needs its start, contact and return in that order (${from}, ${at}, ${to} s)`,
        fix: "name instants with from before at and at before to",
      });
    const speed: number = strikeSpeed(context, props, at);
    const arm: boolean = props.limb === "leftArm" || props.limb === "rightArm";
    const uses: IAutoMovieMotionHumanDefault.IUse[] = [];
    const variations: IAutoMovieMotionHumanVariation.IUse[] = [];
    const read: HumanReachTrajectoryRead = (
      arm ? humanReachTrajectoryArm : humanReachTrajectoryLeg
    )(context, {
      side: props.side,
      goal: props.goal,
      shape: "relaxed",
      opening: at,
      contact: at,
      back: 0,
      uses,
      variations,
      // With no bend named, the middle joint bends toward where the posture
      // so far holds it: the bend the limb has at `from`.
      bend: props.bend ?? {
        type: "pole",
        target: {
          type: "link",
          link: arm ? `${props.side}LowerArm` : `${props.side}LowerLeg`,
        },
      },
    });
    const frame: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(
      context,
      { target: props.goal.target, seconds: at },
    );
    const direction: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineQuaternion.rotateVector(frame.rotation, props.through),
    );
    const travel: number = measure(context, {
      limb: props.limb,
      side: props.side,
      target: props.goal.target,
      seconds: at,
      effector: props.goal.effector,
    }).travel;
    // The limb's three channels recruited proximal to distal as the
    // performer's skill recruits them (Putnam 1993): the effector's path, the
    // middle joint's swivel and the end's attitude, each with its own onset
    // and share of its excursion; the contact's instant and speed unchanged.
    const coordinated: IAutoMovieMotionHumanVariation.ICoordinated =
      AutoMovieMotionHumanVariation.coordination(context, {
        segments: CHANNELS,
        seconds: at - from,
      });
    variations.push(...coordinated.uses);
    const windupRead: HumanReachTrajectoryRead | undefined =
      props.windup?.bend === undefined
        ? undefined
        : (arm ? humanReachTrajectoryArm : humanReachTrajectoryLeg)(
            context,
            {
              side: props.side,
              goal: props.goal,
              shape: "relaxed",
              opening: at,
              contact: at,
              back: 0,
              uses,
              variations,
              bend: props.windup.bend,
            },
          );
    function staged(channel: 1 | 2, seconds: number): number {
      const onset: number = from + (coordinated.onsets[channel] ?? 0);
      return (
        (coordinated.gains[channel] ?? 1) *
        AutoMovieEngineMotionSampling.minimumJerkShare(
          (seconds - onset) / Math.max(at - onset, 1e-9),
        )
      );
    }
    const profile: IStrikeProfile =
      props.impact === undefined
        ? peaked(
            speed,
            Math.min((at - from) / 2, travel / speed) *
              (coordinated.gains[0] ?? 1),
            props.follow,
          )
        : landed(speed, props.impact, props.follow);
    const windup: number = at - profile.before;
    const through: number = at + profile.after;
    if (!(through < to))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "follow",
        value: props.follow,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: (props.follow * (to - at)) / profile.after,
          unit: "m",
        },
        reason: `the follow-through of ${props.follow} m ends ${profile.after} s after the contact, past the return at ${to} s`,
        fix: "shorten the follow-through, or move the return later",
      });
    if (!(windup > from))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "from",
        value: props.from,
        feasible: {
          kind: "range",
          minimum: -Infinity,
          maximum: windup,
          unit: "s",
        },
        reason: `the strike's run toward the contact starts ${profile.before} s before it, at ${windup} s, not after the strike opens at ${from} s`,
        fix: "open the strike earlier, or shorten the follow-through",
      });
    function along(seconds: number): number {
      return profile.along(seconds - at);
    }
    const trajectory: ITrajectory = {
      read: (
        posture: IAutoMovieMotionHumanPosture,
        seconds: number,
      ): IAutoMovieHumanLimbGoal => {
        const goal: IAutoMovieHumanLimbGoal = read(posture, seconds);
        const shift: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
          direction,
          along(seconds),
        );
        // The middle joint swivels from its wind-up bend toward the
        // contact's by its channel's share, a hint the fit bends toward.
        const bend: IAutoMovieVector3 =
          windupRead === undefined
            ? goal.bend
            : AutoMovieEngineVector3.lerp(
                windupRead(posture, seconds).bend,
                goal.bend,
                staged(1, seconds),
              );
        // The end turns from its wind-up attitude toward the contact's by its
        // channel's share, the effector point kept on the path, so the
        // contact's place and speed hold.
        const rotation: IAutoMovieQuaternion | undefined =
          props.windup?.rotation === undefined || goal.rotation === undefined
            ? goal.rotation
            : AutoMovieEngineQuaternion.slerp(
                props.windup.rotation,
                goal.rotation,
                staged(2, seconds),
              );
        const contact: IAutoMovieVector3 = goal.contact ?? ORIGIN;
        const surface: IAutoMovieVector3 =
          goal.rotation === undefined
            ? goal.point
            : AutoMovieEngineVector3.add(
                goal.point,
                AutoMovieEngineQuaternion.rotateVector(goal.rotation, contact),
              );
        const wrist: IAutoMovieVector3 =
          rotation === undefined
            ? goal.point
            : AutoMovieEngineVector3.subtract(
                surface,
                AutoMovieEngineQuaternion.rotateVector(rotation, contact),
              );
        const { elbow: _rule, ...hinted } = goal;
        return {
          ...(windupRead === undefined ? goal : hinted),
          point: AutoMovieEngineVector3.add(wrist, shift),
          bend: AutoMovieEngineVector3.add(bend, shift),
          ...(rotation === undefined ? {} : { rotation }),
        };
      },
      // The path's onset in the chain, within the first half of its way to
      // the wind-up so it still leaves rest before it.
      start: from + Math.min(coordinated.onsets[0] ?? 0, (windup - from) / 2),
      ready: windup,
      relax: through,
      end: to,
      keys: [
        { time: windup, type: "stop" },
        { time: at, type: "pass" },
        { time: through, type: "stop" },
      ],
    };
    return prepareHumanPart({
      tracks: [
        keyedLimb(context, {
          limb: props.limb,
          side: props.side,
          trajectory,
          duration: props.phases.duration,
          command: "AutoMovieMotionHumanReach.strike",
        }),
      ],
      events: [{ name: "contact", share: at / props.phases.duration }],
      defaults: uses,
      variations,
    });
  }

  /**
   * A reach redirected to a new target at an instant: a minimum-jerk
   * submovement from the old target to the new added to the ongoing path on the
   * same clock (Flash and Henis 1991).
   *
   * The old target is where the limb's wrist or ankle stands at `at`: on the
   * goal the last part beneath holds for the limb then (`context.beneath`,
   * bound by `AutoMovieMotionHumanAuthoring.over`), else as the body is
   * entered. The submovement carries the limb's goal by the step from there to
   * the new target, minimum-jerk over `time` from `at`, and keeps it to the
   * action's end; with no `time`, the minimum-jerk time a daily reach takes
   * over that step at its peak speed (1.875 times the step over the peak).
   *
   * The part is one limb track on the limb from `at` to the action's end, keyed
   * at `at` and where the submovement ends: each key the goal beneath there,
   * in the frame that goal is held in and reading the same live input, moved
   * by the step's share; the limb is fitted once at each key on the body as
   * the action is entered, an arm's elbow on its natural pole (Kim, Li,
   * Milutinović and Rosen 2012) and a leg's knee ahead of the body.
   *
   * Skill and seed change nothing here. A key the limb cannot take refuses
   * with the limb fit's kind, its axis under `keys[i]`.
   *
   * @param context The occurrence's context, over the parts that move the limb.
   * @param props The phases, the limb, the new target, the instant and the
   *   time.
   * @returns The part.
   */
  export function redirect<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanReach.IRedirect<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const at: number = props.phases.at(props.at);
    const beneath: humanLimbBeneath.IBeneath | undefined = humanLimbBeneath(
      context,
      props.limb,
      at,
    );
    const entry: prepareHumanLimbTrack.IKey["goal"] = goalAtEntry(
      context,
      props.limb,
      props.side,
    );
    const old: IAutoMovieVector3 =
      beneath === undefined
        ? entry.point
        : humanLimbBeneath.goal(context, beneath, at).world;
    const step: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      AutoMovieMotionHumanFrame.at(context, {
        target: props.target,
        seconds: at,
      }).position,
      old,
    );
    const time: number =
      props.time ?? straight(AutoMovieEngineVector3.length(step));
    // The submovement's share is 0 at its onset and 1 at its end, two stops
    // whose segment is the minimum-jerk quintic (Flash and Hogan 1985).
    const shares: readonly (readonly [number, number])[] =
      time > 0
        ? [
            [at, 0],
            [at + time, 1],
          ]
        : [[at, 1]];
    function key([seconds, share]: readonly [
      number,
      number,
    ]): prepareHumanLimbTrack.IKey {
      const shift: IAutoMovieVector3 = AutoMovieEngineVector3.scale(step, share);
      const held: humanLimbBeneath.IGoal | undefined =
        beneath === undefined
          ? undefined
          : humanLimbBeneath.goal(context, beneath, seconds);
      const world: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        held?.world ?? entry.point,
        shift,
      );
      const bend: IAutoMovieVector3 = props.limb.endsWith("Leg")
        ? AutoMovieEngineVector3.add(entry.bend, shift)
        : (humanNaturalBend(context, props.side, world) ??
          AutoMovieEngineVector3.add(entry.bend, shift));
      const frame: IAutoMovieRigidTransform | undefined = held?.frame;
      return {
        // A goal beneath may still be moving at the onset, so the limb passes
        // through it there; the submovement ends at rest.
        type: share === 0 && beneath !== undefined ? "pass" : "stop",
        time: seconds,
        goal: {
          point:
            frame === undefined
              ? world
              : AutoMovieEngineRigidTransform.localPoint(frame, world),
          rotation: held?.rotation ?? entry.rotation,
          bend:
            frame === undefined
              ? bend
              : AutoMovieEngineRigidTransform.localPoint(frame, bend),
        },
        pose: context.entry.pose,
        ...(frame === undefined ? {} : { frame }),
      };
    }
    return prepareHumanPart({
      tracks: [
        prepareHumanLimbTrack({
          from: at,
          to: props.phases.duration,
          body: context.body,
          limb: props.limb,
          ...(beneath?.input === undefined
            ? {}
            : { input: beneath.input.name }),
          keys: shares.map(key),
          command: "AutoMovieMotionHumanReach.redirect",
          ...(context.work === undefined ? {} : { work: context.work }),
        }),
      ],
      inputs: beneath?.input === undefined ? [] : [beneath.input],
    });
  }

  /**
   * How far a target is from a limb's reach at a second, before any posing: the
   * distance from the shoulder or hip, the reach within the margin, the slack,
   * and the lean or step that would close a negative slack.
   *
   * The root is the shoulder or hip joint on the entry posture and the target
   * the frame's origin at the second. The reach is the limb's two segments as
   * far apart as the margin lets them be (a share of their length, or the
   * middle joint flexed at least the margin's least, by the law of cosines),
   * plus the effector's own distance from the end joint (the hand surface or
   * the held point from the wrist, the sole point from the ankle). The lean is
   * the least forward pitch of the trunk about the hips that brings the target within that reach, up to the defaults' `reach.lean`;
   * where that is not enough, the lean is that limit and the step the slack
   * left there. A leg leans nothing: its step is the whole shortfall. The
   * travel is the effector's straight-line distance from where the entry
   * posture holds it to the target.
   *
   * No refusal; skill and seed change nothing here.
   *
   * @param context The occurrence's context.
   * @param props The limb, the target, the second and the margin.
   * @returns The measurement, metres and degrees.
   */
  export function measure(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanReach.IMeasure,
  ): IAutoMovieMotionHumanReach.IMeasured {
    return measured(context, props, []);
  }
}

/*
 * A limb's goal trajectory over the action and the four instants of its weight:
 * leaving the entry (`start`), on the trajectory (`ready`), leaving it (`relax`)
 * and back on the entry (`end`, absent for a limb that stays).
 */
interface ITrajectory {
  read: HumanReachTrajectoryRead;
  start: number;
  ready: number;
  relax: number;
  end?: number;

  /*
   * The instants its goal is keyed at, from `ready` to `relax` in clock
   * order: a stop where the effector rests, a pass where it moves through.
   */
  keys: readonly ITrajectoryKey[];

  /*
   * The progress of the move from the entry onto the trajectory; minimum-jerk
   * when absent.
   */
  rise?: (share: number) => number;

  /*
   * The events the trajectory's strokes emit, in seconds since the action's
   * start; none when absent.
   */
  events?: readonly { name: string; seconds: number }[];

  /*
   * The contact windows the trajectory's traced paths open on a surface; none
   * when absent.
   */
  contacts?: readonly IAutoMovieMotionHumanContactWindow[];

  /*
   * The trajectory's traced paths, each judged for reach at prepare.
   */
  traces?: readonly ITraced[];
}

/*
 * One instant a trajectory's goal is keyed at.
 */
interface ITrajectoryKey {
  time: number;
  type: "stop" | "pass";
}

/*
 * A trace stage as the reach judges it: its index, its frame, its effector,
 * its opening second, and the path's points at the smallest and the largest
 * size a pass can be drawn at, `count` per size.
 */
interface ITraced {
  index: number;
  frame: IAutoMovieMotionFrameTarget;
  effector: IAutoMovieMotionHumanEffector;
  at: number;
  until: number;
  points: readonly IAutoMovieVector3[];
  count: number;
}

/*
 * The channels a strike stages proximal to distal (Putnam 1993): the
 * effector's path, the middle joint's swivel and the end's attitude. The
 * pelvis and the trunk are Trunk's, so only the limb's three are staged here.
 */
const CHANNELS: number = 3;

/*
 * No offset.
 */
const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/*
 * The goal stages of an arm or a leg as one trajectory: validated in clock order,
 * each goal stage read with its setback before and its retreat after.
 */
function stages(
  context: IAutoMovieMotionHumanActionContext,
  props: Pick<
    IAutoMovieMotionHumanReach.IArm<string>,
    "phases" | "stages" | "from" | "back"
  >,
  side: AutoMovieHumanSide,
  limb: "arm" | "leg",
  shape: IAutoMovieMotionHumanHand.Shape,
  entry: IAutoMovieVector3,
  uses: IAutoMovieMotionHumanDefault.IUse[],
  variations: IAutoMovieMotionHumanVariation.IUse[],
  reader: (
    goal: Omit<IHumanReachTrajectoryGoal, "bend">,
  ) => HumanReachTrajectoryRead,
): ITrajectory {
  const phases: IAutoMovieMotionHumanPhases<string> = props.phases;
  const posture: IAutoMovieMotionHumanPosture = context.entry.posture;
  if (props.stages.length === 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "stages",
      value: [],
      reason: "a reach needs at least one stage to move through",
      fix: "list the goals the limb reaches, in clock order",
    });
  const start: number = props.from === undefined ? 0 : phases.at(props.from);
  const back: number | undefined =
    props.back === undefined ? undefined : phases.at(props.back);
  const holds: IHumanReachTrajectoryHold[] = [];
  let previous: number = start;
  let effector: IAutoMovieMotionHumanEffector | undefined;
  const events: { name: string; seconds: number }[] = [];
  const contacts: IAutoMovieMotionHumanContactWindow[] = [];
  const traces: ITraced[] = [];
  props.stages.forEach(
    (stage: IAutoMovieMotionHumanReach.IStage<string>, i: number): void => {
      if (stage.type === "stroke") {
        const at: number = phases.at(stage.at);
        const until: number = phases.at(stage.until);
        const last: boolean = i === props.stages.length - 1;
        const next: number = last
          ? (back ?? phases.duration)
          : phases.at(props.stages[i + 1]!.at);
        if (
          !(
            previous < at &&
            at < until &&
            (until < next || (last && back === undefined))
          )
        )
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: "stages",
            value: `${i}: ${stage.at}-${stage.until}`,
            reason: `stroke stage ${i} is out of clock order: it runs from ${at} s to ${until} s, after ${previous} s and before ${next} s`,
            fix: "list the stages in clock order, each started after the one before is left",
          });
        const stroked: IHumanStrokeStroked = humanStrokeArm(
          context,
          {
            stroke: stage.stroke,
            ...((stage.effector ?? effector) === undefined
              ? {}
              : { effector: (stage.effector ?? effector)! }),
            count: stage.count,
            at,
            until,
            ...(stage.events === undefined ? {} : { events: stage.events }),
            ...(stage.envelope === undefined
              ? {}
              : { envelope: stage.envelope }),
            ...(holds.length === 0 ? {} : { base: holds.at(-1)!.read }),
            reader: (goal: IAutoMovieMotionHumanEffectorGoal) =>
              reader({
                side,
                goal,
                shape,
                opening: at,
                contact: at,
                back: 0,
                uses,
                variations,
              }),
          },
        );
        holds.push(stroked.hold);
        events.push(...stroked.events);
        variations.push(...stroked.variations);
        previous = until;
        return;
      }
      if (stage.type === "trace") {
        const at: number = phases.at(stage.at);
        const until: number = phases.at(stage.until);
        const last: boolean = i === props.stages.length - 1;
        const next: number = last
          ? (back ?? phases.duration)
          : phases.at(props.stages[i + 1]!.at);
        // A trace may open the instant the goal before it is reached: the
        // goal arrives at rest and the path leaves at rest, so the two join.
        const prior: IAutoMovieMotionHumanReach.IStage<string> | undefined =
          props.stages[i - 1];
        const joined: boolean = prior?.type === "goal";
        if (
          !(
            (previous < at || (joined && previous === at)) &&
            at < until &&
            (until < next || (last && back === undefined))
          )
        )
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: "stages",
            value: `${i}: ${stage.at}-${stage.until}`,
            reason: `trace stage ${i} is out of clock order: it runs from ${at} s to ${until} s, after ${previous} s and before ${next} s`,
            fix: "list the stages in clock order, each started after the one before is left",
          });
        const tracer: IAutoMovieMotionHumanEffector | undefined =
          stage.effector ?? effector;
        if (tracer === undefined)
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: `stages[${i}].effector`,
            value: "trace",
            reason: `trace stage ${i} names no point that traces, and no goal stage before it names one`,
            fix: "name the effector on the trace stage, or bring the effector onto the path's start with a goal stage first",
          });
        const traced: IHumanTraceTimed = humanTraceTimed(
          context,
          {
            path: stage.path,
            frame: stage.frame,
            from: at,
            to: until,
            axis: `stages[${i}].until`,
            label: stage.until,
            uses,
          },
        );
        if (traced.size.use !== undefined) variations.push(traced.size.use);
        const first: IAutoMovieVector3 = traced.local(at);
        const align: IAutoMovieMotionHumanEffectorGoal["align"] =
          stage.align ??
          (stage.effector === undefined && prior?.type === "goal"
            ? (prior.goal.align ??
              (prior.goal.target.type === "site" ? "contact" : "frame"))
            : "frame");
        // The effector held on the path's first point the way a goal holds
        // it, then carried rigidly along the path in the frame: the path lies
        // in the frame, so every point of it turns the effector as the first
        // point does, and the goal's point and bend move by the path's step.
        const onset: HumanReachTrajectoryRead = reader({
          side,
          goal: {
            effector: tracer,
            align,
            target: {
              type: "offset",
              of: stage.frame,
              transform: {
                position: first,
                rotation: AutoMovieEngineQuaternion.identity(),
              },
            },
            ...(stage.contact === undefined ? {} : { freedom: stage.contact }),
          },
          shape,
          opening: at,
          contact: at,
          back: 0,
          uses,
          variations,
        });
        // A path traced on a performer or on a prop that moves on its own
        // rides that frame at every second, as the onset's goal does.
        const live: boolean = humanReachTrajectoryTracked(
          context,
          stage.frame,
        );
        holds.push({
          from: at,
          to: until,
          read: (
            now: IAutoMovieMotionHumanPosture,
            seconds: number,
          ): IAutoMovieHumanLimbGoal => {
            const goal: IAutoMovieHumanLimbGoal = onset(now, seconds);
            const frame: IAutoMovieRigidTransform =
              AutoMovieMotionHumanFrame.at(context, {
                target: stage.frame,
                seconds: live ? seconds : at,
                before: (): IAutoMovieMotionHumanPosture => now,
              });
            const shift: IAutoMovieVector3 =
              AutoMovieEngineQuaternion.rotateVector(
                frame.rotation,
                AutoMovieEngineVector3.subtract(traced.local(seconds), first),
              );
            return {
              ...goal,
              point: AutoMovieEngineVector3.add(goal.point, shift),
              bend: AutoMovieEngineVector3.add(goal.bend, shift),
            };
          },
        });
        if (stage.contact !== undefined)
          contacts.push(
            ...humanTraceContacts(
              stage.frame,
              limb === "arm" ? `${side}Hand` : `${side}Foot`,
              humanTraceSurfaces(traced, at, until),
              phases.duration,
            ),
          );
        traces.push({
          index: i,
          frame: stage.frame,
          effector: tracer,
          at,
          until,
          points: humanTraceExtremes(traced),
          count: traced.points.length,
        });
        effector = tracer;
        previous = until;
        return;
      }
      if (stage.type !== "goal") return;
      const at: number = phases.at(stage.at);
      const until: number =
        stage.until === undefined
          ? i === props.stages.length - 1 && back === undefined
            ? phases.duration
            : at
          : phases.at(stage.until);
      const last: boolean = i === props.stages.length - 1;
      const next: number = last
        ? (back ?? phases.duration)
        : phases.at(props.stages[i + 1]!.at);
      // Each stage is reached after the one before is left, and left before
      // the next is reached or the limb is back; a last stage the limb stays
      // on holds to the action's end.
      // A trace may open the instant this goal is reached (`trace` stage).
      const joined: boolean =
        !last && props.stages[i + 1]!.type === "trace" && until === next;
      const ordered: boolean =
        previous < at &&
        at <= until &&
        (until < next || joined || (last && back === undefined));
      if (!ordered)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: "stages",
          value: `${i}: ${stage.at}${stage.until === undefined ? "" : `-${stage.until}`}`,
          reason: `stage ${i} is out of clock order: it is reached at ${at} s and left at ${until} s, after ${previous} s and before ${next} s`,
          fix: "list the stages in clock order, each reached after the one before is left",
        });
      effector = stage.goal.effector;
      const goal: Omit<IHumanReachTrajectoryGoal, "bend" | "back"> = {
        side,
        goal: stage.goal,
        shape,
        opening: at,
        contact: at,
        uses,
        variations,
      };
      const setback: number = stage.goal.setback ?? 0;
      if (setback > 0) {
        const lead: number = Math.min(straight(setback), (at - previous) / 2);
        holds.push({
          from: at - lead,
          to: at - lead,
          read: reader({ ...goal, back: setback }),
        });
      }
      // The aimed move into the goal and its endpoint vary with the
      // performer, judged from where the trajectory stands before it on the
      // entry posture; the goal itself was judged on its nominal place.
      const nominal: HumanReachTrajectoryRead = reader({ ...goal, back: 0 });
      const before: IAutoMovieVector3 =
        holds.length === 0
          ? entry
          : holds[holds.length - 1]!.read(posture, holds[holds.length - 1]!.to)
              .point;
      const arrival: IAutoMovieVector3 = nominal(posture, at).point;
      const rotation: IAutoMovieQuaternion = AutoMovieMotionHumanFrame.at(
        context,
        { target: stage.goal.target, seconds: at },
      ).rotation;
      // A touch is met exactly at its instant: its endpoint draws no scatter,
      // and the arm planner meets the site there to the touch's precision
      // (`IAutoMovieHumanLimbGoal.touch`), so two hands meeting at one shared
      // contact meet each other, not each its own region of it.
      const touch: boolean = stage.touch === true;
      if (touch) defaulted(context, "contact.touch", uses);
      const shift: IAutoMovieVector3 = touch
        ? { x: 0, y: 0, z: 0 }
        : humanReachVariationScatter(context, {
            goal: stage.goal,
            rotation,
            from: before,
            to: arrival,
            channel: `${side}/${i}`,
            variations,
          });
      const progress: (share: number) => number =
        humanReachVariationAimed(context, {
          goal: stage.goal,
          rotation,
          from: before,
          to: arrival,
          seconds:
            at - (holds.length === 0 ? start : holds[holds.length - 1]!.to),
          uses,
          variations,
        });
      holds.push({
        from: at,
        to: until,
        read: (
          now: IAutoMovieMotionHumanPosture,
          seconds: number,
        ): IAutoMovieHumanLimbGoal => {
          const placed: IAutoMovieHumanLimbGoal = nominal(now, seconds);
          if (touch)
            return seconds === at ? { ...placed, touch: true } : placed;
          return {
            ...placed,
            point: AutoMovieEngineVector3.add(placed.point, shift),
            bend: AutoMovieEngineVector3.add(placed.bend, shift),
          };
        },
        progress,
      });
      const retreat: number = stage.goal.retreat ?? 0;
      if (retreat > 0 && until < next) {
        const lag: number = Math.min(straight(retreat), (next - until) / 2);
        holds.push({
          from: until + lag,
          to: until + lag,
          read: reader({ ...goal, back: retreat }),
        });
      }
      previous = holds[holds.length - 1]!.to;
    },
  );
  const first: IHumanReachTrajectoryHold = holds[0]!;
  return {
    read: humanReachTrajectory(holds),
    start,
    ready: first.from,
    // Each stage is reached and left at rest, so its ends are stops.
    keys: holds.flatMap(
      (hold: IHumanReachTrajectoryHold): ITrajectoryKey[] =>
        hold.to > hold.from
          ? [
              { time: hold.from, type: "stop" },
              { time: hold.to, type: "stop" },
            ]
          : [{ time: hold.from, type: "stop" }],
    ),
    relax: back === undefined ? phases.duration : holds[holds.length - 1]!.to,
    ...(back === undefined ? {} : { end: back }),
    ...(first.progress === undefined ? {} : { rise: first.progress }),
    events,
    contacts,
    traces,
  };
}

/*
 * A trajectory's stroke events as shares of the action's duration.
 */
function shared(trajectory: ITrajectory, duration: number): IAutoMovieMotionEvent[] {
  return (trajectory.events ?? []).map(
    (event: { name: string; seconds: number }): IAutoMovieMotionEvent => ({
      name: event.name,
      share: event.seconds / duration,
    }),
  );
}

/*
 * The minimum-jerk time a daily reach takes over a straight stretch at its
 * peak speed: 1.875 times the stretch over the peak.
 */
function straight(metres: number): number {
  return (1.875 * metres) / HUMAN_ARM_PLANNED_PEAK;
}

/*
 * An arm's part: its stages as one planned trajectory from the entry angles,
 * the recourse for every goal beyond reach, and the hand's shape. `on` is the
 * other arm's bone a dependent arm rides; `null` rides nothing (the first arm
 * of a crossed pair); `undefined` rides the performer's own segment a goal
 * lays the hand on, if any.
 */
function planArm(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanReach.IArm<string>,
  on: AutoMovieHumanoidBone | null | undefined,
  group?: IGroup,
): IAutoMovieMotionHumanAuthoring.IPart {
  const uses: IAutoMovieMotionHumanDefault.IUse[] = [];
  const variations: IAutoMovieMotionHumanVariation.IUse[] = [];
  const shape: IAutoMovieMotionHumanHand.Shape = props.shape ?? "relaxed";
  const trajectory: ITrajectory = stages(
    context,
    props,
    props.side,
    "arm",
    shape,
    handAtEntry(context, props.side).position,
    uses,
    variations,
    (goal) =>
      humanReachTrajectoryArm(context, {
        ...goal,
        ...(props.elbow === undefined ? {} : { bend: props.elbow }),
      }),
  );
  const {
    leans,
    parts: recruits,
    leaned,
  } = recourse(context, props, trajectory, uses);
  // The bone the hand's region rides: the other arm's for a dependent arm,
  // none for the first arm of a crossed pair, else the performer's own
  // segment a goal lays the hand on.
  const rides: AutoMovieHumanoidBone | undefined =
    on === null
      ? undefined
      : (on ??
        props.stages
          .map((stage: IAutoMovieMotionHumanReach.IStage<string>) =>
            stage.type === "goal"
              ? humanReachTrajectoryOwn(context, stage.goal.target)
              : undefined,
          )
          .find(
            (bone: AutoMovieHumanoidBone | undefined) => bone !== undefined,
          ));
  const weight: (seconds: number) => number = weighed(trajectory);
  // What the arm keeps clear of, laid on every goal it plans.
  const kept:
    | ((
        goal: IAutoMovieHumanLimbGoal,
        seconds: number,
      ) => IAutoMovieHumanLimbGoal)
    | undefined =
    props.keep === undefined
      ? undefined
      : humanClearanceSubjectsKeeper(context, props.keep);
  const arm: IAutoMovieMotionHumanPrimitive = humanArmCarryCarried({
    body: context.body,
    side: props.side,
    from: trajectory.start,
    to: trajectory.end ?? props.phases.duration,
    rest: humanArmAnglesAngles(context.entry.pose, props.side),
    goal:
      kept === undefined
        ? (posture: IAutoMovieMotionHumanPosture, seconds: number) =>
            trajectory.read(posture, seconds)
        : (posture: IAutoMovieMotionHumanPosture, seconds: number) =>
            kept(trajectory.read(posture, seconds), seconds),
    weight,
    span: {
      start: trajectory.start,
      ready: trajectory.ready,
      relax: trajectory.relax,
      end: trajectory.end ?? props.phases.duration,
    },
    ...(rides === undefined ? {} : { on: rides }),
    ...(props.rests === undefined ? {} : { rests: props.rests }),
    ...(group === undefined
      ? {}
      : group.kind === "together"
        ? { together: group.plan }
        : { beside: group.plan }),
  });
  // The reach refusal judged at prepare on the posture beneath each goal
  // stage's arrival (the act's primitives and earlier stages applied), for
  // every goal no lean was offered for; the lean part judges its own.
  const judged: IAutoMovieMotionHumanPrimitive = {
    ...arm,
    ...(trajectory.contacts === undefined || trajectory.contacts.length === 0
      ? {}
      : { contacts: [...(arm.contacts ?? []), ...trajectory.contacts] }),
    prepare: (before: IAutoMovieMotionHumanPrimitive.Reader): void => {
      judge(context, props, leans, before);
      judgeTraces(
        context,
        props.side,
        (trajectory.traces ?? []).filter(
          (trace: ITraced): boolean => !leaned.has(trace.index),
        ),
        before,
      );
      arm.prepare?.(before);
    },
  };
  const primitives: IAutoMovieMotionHumanPrimitive[] = [judged];
  if (props.shape !== undefined) {
    const fingers: ReturnType<
      typeof prepareHumanHandFingerWriter
    > = prepareHumanHandFingerWriter(props.side, props.shape);
    primitives.push({
      channels: [`${props.side}Hand`],
      from: trajectory.start,
      to: trajectory.end ?? props.phases.duration,
      write: (
        posture: IAutoMovieMotionHumanPosture,
        seconds: number,
      ): IAutoMovieMotionHumanPosture => {
        const joints: IAutoMovieMotionHumanPosture["joints"] = {
          ...posture.joints,
        };
        // Formed over the reach; a returning arm keeps it to the end.
        fingers(joints, 0, seconds >= trajectory.ready ? 1 : weight(seconds));
        return { ...posture, joints };
      },
    });
  }
  return merge([
    {
      primitives,
      modifiers: [],
      events: shared(trajectory, props.phases.duration),
      claims: [],
      defaults: uses,
      leans,
      attachments: [],
      variations,
    },
    ...recruits,
  ]);
}

/*
 * The recourse of every goal stage beyond the arm's reach within its margin at
 * its arrival, on the posture beneath the arm there (IArm.beneath, the base
 * the law builds first; the entry posture when absent), the posture the reach
 * check at prepare reads, climbing the ladder in order: a lean is listed for the act's one
 * trunk solve, from the stage's reach to the upright instant (the arm's return,
 * or the action's end), held to the action's end at the need read at the
 * arrival for a last stage the arm stays on; a lowering is the least upright crouch
 * (`AutoMovieMotionHumanTrunk.crouch`) that sinks the shoulder within reach;
 * a turn the least turn of the trunk about the vertical
 * (`AutoMovieMotionHumanTrunk.turn`) that swings it within reach; a rise the
 * least heel rise onto both balls (`AutoMovieMotionHumanFoot.rock`) that
 * lifts it within reach, held from the goal's arrival to its leave; each
 * recruited once for the act, as far as its farthest goal needs. A step is
 * the base's one adjustment step toward the goal's stance
 * (`AutoMovieMotionHumanStep.stance`, walked by
 * `AutoMovieMotionHumanStep.toward`) within the approach, taken once. A rung that
 * cannot close the gap where the target lies (a lowering for a target above
 * the shoulder or too far out, a turn beyond the trunk's twist, a rise for a
 * target below the shoulder) is passed; a ladder with no rung left refuses
 * the goal. A goal a lowering or a turn serves is judged again at prepare, on
 * the posture they give.
 */
function recourse(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanReach.IArm<string>,
  trajectory: ITrajectory,
  uses: IAutoMovieMotionHumanDefault.IUse[],
): {
  leans: IAutoMovieMotionHumanAuthoring.ILean[];
  parts: IAutoMovieMotionHumanAuthoring.IPart[];
  leaned: ReadonlySet<number>;
} {
  const leans: IAutoMovieMotionHumanAuthoring.ILean[] = [];
  // The trace stages whose farthest point is offered to the act's lean, which
  // judges them itself.
  const leaned: Set<number> = new Set();
  const limb: IAutoMovieMotionHumanReach.Limb = `${props.side}Arm`;
  const upright: number =
    props.upright === undefined
      ? (trajectory.end ?? props.phases.duration)
      : props.phases.at(props.upright);
  if (props.upright !== undefined && upright < trajectory.relax)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "upright",
      value: props.upright,
      reason: `the body is upright at ${upright} s, before the arm leaves its last goal at ${trajectory.relax} s`,
      fix: "name an upright instant at or after the last stage's leave",
    });
  let ladder: readonly IAutoMovieMotionHumanReach.Recourse[] | undefined =
    props.recourse;
  // The posture each goal's reach is judged on: the base beneath the arm at
  // the goal's arrival when the law gives it, the posture the reach check at
  // prepare reads (`judge`), so the two agree; the entry posture otherwise.
  function beneath(seconds: number): IAutoMovieMotionHumanPosture {
    return props.beneath?.(seconds) ?? context.entry.posture;
  }
  let opened: number = trajectory.start;
  let openedName: string = props.from ?? "start";
  const uprightName: string = props.upright ?? props.back ?? "end";
  // The trunk has one owner per act, so each rung recruits it once: as deep
  // and as far as its farthest goal needs, from the first goal it serves to
  // the upright instant.
  const recruited: Partial<Record<"lower" | "turn", IRecruit>> = {};
  // The base rises on the toes once and steps once for the act.
  const based: {
    risen?: { angle: number; from: string; peak: string; until: string };
    stepped?: { root: IAutoMovieRigidTransform; from: string; to: string };
  } = {};
  function recruit(
    rung: "lower" | "turn",
    amount: number,
    from: string,
    opening: number,
    arrival: number,
    leave: number,
  ): void {
    const known: IRecruit | undefined = recruited[rung];
    if (known === undefined) {
      recruited[rung] = {
        amount,
        from,
        rise: arrival - opening,
        fall: Math.max(0, upright - Math.max(leave, arrival)),
      };
      return;
    }
    if (Math.abs(amount) > Math.abs(known.amount)) known.amount = amount;
  }
  props.stages.forEach(
    (stage: IAutoMovieMotionHumanReach.IStage<string>, i: number): void => {
      // A traced path's farthest point is offered to the act's lean over the
      // trace, as a goal's target is, so the whole path stays within reach.
      if (stage.type === "trace") {
        const trace: ITraced | undefined = (trajectory.traces ?? []).find(
          (one: ITraced): boolean => one.index === i,
        );
        const from: number = opened;
        opened = trace?.until ?? opened;
        openedName = stage.until;
        if (trace === undefined) return;
        const far: IAutoMovieMotionHumanEffectorGoal = farthest(
          context,
          props.side,
          trace,
        );
        const stated: boolean = props.recourse !== undefined;
        if (stated && !props.recourse!.includes("lean")) return;
        if (!stated) {
          const slack: number = measured(
            context,
            {
              limb,
              side: props.side,
              target: far.target,
              seconds: trace.at,
              effector: trace.effector,
            },
            uses,
          ).slack;
          if (slack >= 0) return;
          if (ladder === undefined) {
            const valued: IAutoMovieMotionHumanDefault.IValued =
              AutoMovieMotionHumanDefaults.value(context, {
                key: "reach.recourse",
              });
            uses.push(valued.use);
            ladder = Array.isArray(valued.value)
              ? (valued.value as readonly IAutoMovieMotionHumanReach.Recourse[])
              : [];
          }
          if (!ladder.includes("lean")) return;
        }
        // Every point of the path, at either size a pass can be drawn at,
        // is kept within reach by the one lean: a lean that brings the
        // farthest point in may carry another out.
        leaned.add(i);
        for (const goal of pointsOf(trace))
          leans.push({
            goal,
            side: props.side,
            from,
            at: trace.at,
            until: trace.until,
            to: Math.max(upright, trace.until),
          });
        return;
      }
      if (stage.type !== "goal") return;
      const at: number = props.phases.at(stage.at);
      const until: number =
        stage.until === undefined ? at : props.phases.at(stage.until);
      // A last stage the arm stays on holds its goal to the action's end
      // (`trajectory.relax`), so the lean serving it holds as long. Its need is
      // read at the arrival alone and kept, as a hold whose base and goal are
      // fixed keeps its pose (`ILean.read`).
      const kept: boolean =
        stage.until === undefined &&
        i === props.stages.length - 1 &&
        trajectory.end === undefined;
      const goal: IAutoMovieMotionHumanReachGoalStage<string>["goal"] =
        stage.goal;
      function leaning(from: number): IAutoMovieMotionHumanAuthoring.ILean {
        return {
          goal,
          side: props.side,
          from,
          at,
          until: kept ? trajectory.relax : Math.max(at, until),
          ...(kept ? { read: at } : {}),
          to: Math.max(upright, kept ? trajectory.relax : until),
        };
      }
      // A goal on the performer's own body moves with the posture the act
      // gives it (a palm on a thigh the act's crouch lowers), so the entry
      // posture says nothing of whether it is reached; the arm's planner
      // judges it on the posture beneath it and refuses what it cannot meet.
      if (
        humanReachTrajectoryLive(context, stage.goal.target) &&
        humanReachTrajectoryPartner(context, stage.goal.target) === undefined
      ) {
        opened = until;
        openedName = stage.until ?? stage.at;
        return;
      }
      // A stated ladder climbs nothing when the act is built: its lean rung
      // offers the goal to the act's one lean, which solves to the least lean
      // on the posture beneath (none when none is needed), and every other
      // goal is judged at prepare on that posture.
      if (props.recourse !== undefined) {
        if (props.recourse.includes("lean")) leans.push(leaning(opened));
        opened = until;
        openedName = stage.until ?? stage.at;
        return;
      }
      const reach: IAutoMovieMotionHumanReach.IMeasured = measured(
        context,
        {
          limb,
          side: props.side,
          target: stage.goal.target,
          seconds: at,
          effector: stage.goal.effector,
          ...(stage.goal.margin === undefined
            ? {}
            : { margin: stage.goal.margin }),
        },
        uses,
        props.beneath,
      );
      const reached: number = opened;
      const reachedName: string = openedName;
      opened = until;
      openedName = stage.until ?? stage.at;
      if (reach.slack >= 0) return;
      if (ladder === undefined) {
        const valued: IAutoMovieMotionHumanDefault.IValued =
          AutoMovieMotionHumanDefaults.value(context, {
            key: "reach.recourse",
          });
        uses.push(valued.use);
        ladder = Array.isArray(valued.value)
          ? (valued.value as readonly IAutoMovieMotionHumanReach.Recourse[])
          : [];
      }
      const above: boolean = targetAboveShoulder(
        context,
        props.side,
        stage.goal,
        at,
        beneath(at),
      );
      const gap: IGap = gapOf(
        context,
        props.side,
        stage.goal,
        at,
        reach.reach,
        beneath(at),
      );
      for (const rung of ladder) {
        if (rung === "lean") {
          leans.push(leaning(reached));
          return;
        }
        if (rung === "lower") {
          const drop: number | null = above ? null : lowering(gap);
          if (drop === null) continue;
          recruit("lower", drop, reachedName, reached, at, until);
          return;
        }
        if (rung === "turn") {
          const yaw: number | null = turning(context, gap);
          if (yaw === null) continue;
          recruit("turn", yaw, reachedName, reached, at, until);
          return;
        }
        if (rung === "step") {
          if (based.stepped !== undefined) return;
          const stance: IAutoMovieMotionHumanStep.IStance =
            AutoMovieMotionHumanStep.stance(context, {
              goals: [stage.goal],
              candidates: ["stay", "step"],
            });
          if (stance.candidate === "stay") continue;
          based.stepped = {
            root: stance.root,
            from: reachedName,
            to: stage.at,
          };
          return;
        }
        // A rise onto the toes only lifts the shoulder.
        if (rung === "rise") {
          const angle: number | null = above ? rising(context, gap) : null;
          if (angle === null) continue;
          if (based.risen === undefined)
            based.risen = {
              angle,
              from: reachedName,
              peak: stage.at,
              until: stage.until ?? stage.at,
            };
          else based.risen.angle = Math.max(based.risen.angle, angle);
          return;
        }
      }
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: `stages[${i}].goal.target`,
        value: reach.distance,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: reach.reach,
          unit: "m",
        },
        reason: `the ${props.side} arm reaches ${mm(reach.reach)} mm from the shoulder within its margin, and the target lies ${mm(reach.distance)} mm away with no recourse left to close the gap`,
        fix: "bring the target nearer, widen the margin, or add a rung such as lean to the recourse",
      });
    },
  );
  const parts: IAutoMovieMotionHumanAuthoring.IPart[] = [];
  const lower: IRecruit | undefined = recruited.lower;
  if (lower !== undefined)
    parts.push(
      AutoMovieMotionHumanTrunk.crouch(context, {
        phases: props.phases,
        from: lower.from,
        to: uprightName,
        rise: lower.rise,
        fall: lower.fall,
        depth: lower.amount,
        pitch: 0,
      }),
    );
  const turn: IRecruit | undefined = recruited.turn;
  if (turn !== undefined)
    parts.push(
      AutoMovieMotionHumanTrunk.turn(context, {
        phases: props.phases,
        from: turn.from,
        to: uprightName,
        rise: turn.rise,
        fall: turn.fall,
        by: { type: "yaw", degrees: turn.amount },
      }),
    );
  const risen: (typeof based)["risen"] = based.risen;
  if (risen !== undefined)
    for (const foot of ["left", "right"] as const)
      parts.push(
        AutoMovieMotionHumanFoot.rock(context, {
          phases: props.phases,
          side: foot,
          point: "ball",
          angle: risen.angle,
          from: risen.from,
          peak: risen.peak,
          until: risen.until,
          to: uprightName,
        }),
      );
  const stepped: (typeof based)["stepped"] = based.stepped;
  if (stepped !== undefined)
    parts.push(
      AutoMovieMotionHumanStep.toward(context, {
        phases: props.phases,
        target: { type: "world", transform: stepped.root },
        from: stepped.from,
        to: stepped.to,
      }),
    );
  return { leans, parts, leaned };
}

/*
 * The least rise onto the balls of both feet that lifts the shoulder to bring
 * a target above it within reach, degrees of heel rise, within the ankle's
 * plantar flexion. The shoulder must rise by `L` solving
 * `h^2 + (v_y - L)^2 = R^2`, its least root, for the target's horizontal
 * offset `h` and height `v_y` over the shoulder. Rocking the foot by `a`
 * about the ball lifts the ankle, which sits `d` behind the ball and `e`
 * above it, by `d sin a + e (cos a - 1)`, so `a` solves
 * `sqrt(d^2 + e^2) sin(a + atan2(e, d)) = L + e`. None where the horizontal
 * offset alone is beyond reach, or the rise passes the ankle's range.
 */
function rising(
  context: IAutoMovieMotionHumanActionContext,
  gap: IGap,
): number | null {
  const v: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    gap.target,
    gap.shoulder,
  );
  const across: number = v.x * v.x + v.z * v.z;
  if (across >= gap.reach * gap.reach) return null;
  const lift: number = v.y - Math.sqrt(gap.reach * gap.reach - across);
  if (!(lift > 0)) return null;
  const ball: IAutoMovieVector3 = context.body.surfaces.sockets.ballLeft.point;
  const d: number = Math.hypot(ball.x, ball.z);
  const e: number = -ball.y;
  const lever: number = Math.hypot(d, e);
  if (lift + e > lever) return null;
  const degrees: number =
    ((Math.asin((lift + e) / lever) - Math.atan2(e, d)) * 180) / Math.PI;
  const flexion: IAutoMovieMotionHumanLimits.IRange | undefined =
    AutoMovieMotionHumanLimits.of(context).joints.leftFoot?.flexion;
  const room: number =
    flexion === undefined
      ? Infinity
      : Math.max(Math.abs(flexion.minimum), Math.abs(flexion.maximum));
  return degrees > 0 && degrees <= room ? degrees : null;
}

/*
 * A rung's recruitment of the trunk: how deep (metres) or how far (degrees,
 * toward the left positive), from which instant, over which ramps.
 */
interface IRecruit {
  amount: number;
  from: string;
  rise: number;
  fall: number;
}

/*
 * A goal's place against the shoulder at its arrival on the posture beneath
 * (the law's base there, else the entry posture): the shoulder, the hips'
 * point the trunk turns about, the target and the arm's reach within its
 * margin, world metres.
 */
interface IGap {
  shoulder: IAutoMovieVector3;
  pivot: IAutoMovieVector3;
  target: IAutoMovieVector3;
  reach: number;
}

function gapOf(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  goal: IAutoMovieMotionHumanEffectorGoal,
  seconds: number,
  reach: number,
  posture: IAutoMovieMotionHumanPosture,
): IGap {
  const target: IAutoMovieVector3 = AutoMovieMotionHumanFrame.at(context, {
    target: goal.target,
    seconds,
    before: (): IAutoMovieMotionHumanPosture => posture,
  }).position;
  return {
    shoulder: checkHumanReach(context.body, posture, `${side}Arm`, target)
      .root,
    pivot: posture.root,
    target,
    reach,
  };
}

/*
 * The least drop of an upright crouch that brings a target below the
 * shoulder within reach (`humanTrunkReachLower`'s closed form). None where
 * the target's horizontal offset alone is beyond reach, which no lowering
 * closes.
 */
function lowering(gap: IGap): number | null {
  return humanTrunkReachLower(gap);
}

/*
 * The least turn of the trunk about the vertical through the hips that
 * brings a target within reach, degrees toward the performer's left, within
 * the trunk's axial range. Turning by `θ` carries the shoulder's horizontal
 * offset `r` from the hips round to azimuth `α_r + θ`, so with `t` the
 * target's offset and `v_y` its height above the shoulder the distance is
 * `|t|^2 + |r|^2 - 2|t||r|cos(α_t - α_r - θ) + v_y^2`; it is within the reach
 * `R` while the angle's cosine is at least
 * `c = (|t|^2 + |r|^2 + v_y^2 - R^2) / (2|t||r|)`, so the least turn is the
 * azimuth gap less `acos(c)`. None where no azimuth reaches (`c > 1`) or the
 * turn passes the range the lumbar and thoracic joints twist through.
 */
function turning(
  context: IAutoMovieMotionHumanActionContext,
  gap: IGap,
): number | null {
  const r: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    gap.shoulder,
    gap.pivot,
  );
  const t: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    gap.target,
    gap.pivot,
  );
  const rh: number = Math.hypot(r.x, r.z);
  const th: number = Math.hypot(t.x, t.z);
  if (rh === 0 || th === 0) return null;
  const vy: number = gap.target.y - gap.shoulder.y;
  const c: number =
    (th * th + rh * rh + vy * vy - gap.reach * gap.reach) / (2 * th * rh);
  if (c > 1) return null;
  let phi: number = Math.atan2(t.x, t.z) - Math.atan2(r.x, r.z);
  phi -= 2 * Math.PI * Math.round(phi / (2 * Math.PI));
  const turn: number =
    Math.sign(phi) * Math.max(0, Math.abs(phi) - Math.acos(Math.max(-1, c)));
  const degrees: number = (turn * 180) / Math.PI;
  if (degrees === 0) return null;
  // The trunk turns by its lumbar and thoracic twist, each within its range.
  const joints: IAutoMovieMotionHumanLimits["joints"] =
    AutoMovieMotionHumanLimits.of(context).joints;
  const room: number = TRUNK_TWIST.reduce(
    (sum: number, bone: AutoMovieHumanoidBone): number => {
      const twist: IAutoMovieMotionHumanLimits.IRange | undefined =
        joints[bone]?.twist;
      if (twist === undefined) return sum;
      return sum + (degrees > 0 ? twist.maximum : -twist.minimum);
    },
    0,
  );
  return Math.abs(degrees) <= room ? degrees : null;
}

/*
 * The joints the trunk's turn twists (`AutoMovieMotionHumanTrunk.turn`): the
 * lumbar and the thoracic.
 */
const TRUNK_TWIST: readonly AutoMovieHumanoidBone[] = ["spine", "chest"];

/*
 * Millimetres to the unit, for a refusal's reason.
 */
function mm(metres: number): string {
  return (1000 * metres).toFixed(0);
}

/*
 * Whether a goal's target lies above the arm's shoulder on the posture beneath
 * (the law's base at the goal's arrival, else the entry posture).
 */
function targetAboveShoulder(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  goal: IAutoMovieMotionHumanEffectorGoal,
  seconds: number,
  posture: IAutoMovieMotionHumanPosture,
): boolean {
  const target: IAutoMovieVector3 = AutoMovieMotionHumanFrame.at(context, {
    target: goal.target,
    seconds,
    before: (): IAutoMovieMotionHumanPosture => posture,
  }).position;
  return (
    target.y >
    checkHumanReach(context.body, posture, `${side}Arm`, target).root.y
  );
}

/*
 * A trajectory's weight: 0 before it starts, minimum-jerk up to 1 at `ready`, 1
 * on the trajectory, minimum-jerk back to 0 at `end`, or 1 to the end for a limb
 * that stays.
 */
function weighed(trajectory: ITrajectory): (seconds: number) => number {
  return (seconds: number): number => {
    if (seconds <= trajectory.start) return 0;
    if (seconds < trajectory.ready)
      return (trajectory.rise ?? AutoMovieEngineMotionSampling.minimumJerkShare)(
        (seconds - trajectory.start) / (trajectory.ready - trajectory.start),
      );
    if (seconds <= trajectory.relax || trajectory.end === undefined) return 1;
    if (seconds >= trajectory.end) return 0;
    return (
      1 -
      AutoMovieEngineMotionSampling.minimumJerkShare(
        (seconds - trajectory.relax) / (trajectory.end - trajectory.relax),
      )
    );
  };
}

/*
 * A limb's goal as the body is entered: its end joint's place and turn, and
 * its middle joint's place as the bend.
 */
function goalAtEntry(
  context: IAutoMovieMotionHumanActionContext,
  limb: IAutoMovieMotionHumanReach.Limb,
  side: AutoMovieHumanSide,
): prepareHumanLimbTrack.IKey["goal"] {
  const arm: boolean = limb.endsWith("Arm");
  const end: AutoMovieHumanoidBone = arm ? `${side}Hand` : `${side}Foot`;
  const middle: AutoMovieHumanoidBone = arm
    ? `${side}LowerArm`
    : `${side}LowerLeg`;
  const bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
    poseBones(context.body, context.entry.pose, undefined, new Set([end, middle]));
  return {
    point: bones.get(end)!.worldPosition,
    rotation: bones.get(end)!.worldRotation,
    bend: bones.get(middle)!.worldPosition,
  };
}

/*
 * A limb keyed along its trajectory: at rest on its entry goal at the
 * trajectory's start, on the trajectory's goal at each of its keys, read on the
 * body as it is entered, and back on its entry goal at its end, each key
 * fitted once (`prepareHumanLimbTrack`). A goal that leaves the hand's turn
 * free keeps the entry's.
 */
function keyedLimb(
  context: IAutoMovieMotionHumanActionContext,
  props: {
    limb: IAutoMovieMotionHumanReach.Limb;
    side: AutoMovieHumanSide;
    trajectory: ITrajectory;
    duration: number;
    command: string;
  },
): IAutoMovieMotionHumanPreparedLimb {
  const entry: prepareHumanLimbTrack.IKey["goal"] = goalAtEntry(
    context,
    props.limb,
    props.side,
  );
  const trajectory: ITrajectory = props.trajectory;
  const keys: prepareHumanLimbTrack.IKey[] = [
    { time: trajectory.start, type: "stop" as const, goal: entry },
    ...trajectory.keys.map(
      (
        key: ITrajectoryKey,
      ): Omit<prepareHumanLimbTrack.IKey, "pose"> => {
        const goal: IAutoMovieHumanLimbGoal = trajectory.read(
          context.entry.posture,
          key.time,
        );
        return {
          ...key,
          goal: { ...goal, rotation: goal.rotation ?? entry.rotation },
        };
      },
    ),
    ...(trajectory.end === undefined
      ? []
      : [{ time: trajectory.end, type: "stop" as const, goal: entry }]),
  ]
    .filter(
      (
        key: Omit<prepareHumanLimbTrack.IKey, "pose">,
        i: number,
        all: Omit<prepareHumanLimbTrack.IKey, "pose">[],
      ): boolean => i === 0 || key.time > all[i - 1]!.time,
    )
    .map(
      (
        key: Omit<prepareHumanLimbTrack.IKey, "pose">,
      ): prepareHumanLimbTrack.IKey => ({ ...key, pose: context.entry.pose }),
    );
  return prepareHumanLimbTrack({
    from: trajectory.start,
    to: trajectory.end ?? props.duration,
    body: context.body,
    limb: props.limb,
    keys,
    command: props.command,
    ...(context.work === undefined ? {} : { work: context.work }),
  });
}

/*
 * A strike's contact speed: the stated speed, or the released prop's launch
 * speed at the contact.
 */
function strikeSpeed(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanReach.IStrike<string>,
  at: number,
): number {
  const drive: IAutoMovieMotionHumanReach.IDrive = props.drive;
  if (drive.type === "release") {
    const launch: IAutoMovieMotionPropLaunch | undefined = context
      .prop(drive.prop)
      .launchAt?.(at);
    if (launch === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "drive",
        value: drive.prop,
        reason: `${drive.prop} is not launched at the contact (${at} s), so it gives no speed`,
        fix: "launch the prop at the strike's contact instant, or state the speed",
      });
    return AutoMovieEngineVector3.length(launch.velocity);
  }
  if (!(drive.speed > 0))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "drive.speed",
      value: drive.speed,
      feasible: { kind: "range", minimum: 0, maximum: Infinity, unit: "m/s" },
      reason: "a strike meets its goal at a positive speed",
      fix: "state the contact speed in metres per second, above 0",
    });
  return drive.speed;
}

/*
 * The share of a minimum-jerk speed rise's distance covered by a share of its
 * time: the integral of `10 u^3 - 15 u^4 + 6 u^5`, which is 1/2 at the end.
 */
function risen(u: number): number {
  const v: number = Math.max(0, Math.min(1, u));
  return v ** 4 * (2.5 - 3 * v + v * v);
}

/*
 * A strike's run along its line, about the contact: how long before the
 * contact it leaves the wind-up, how long after it stops, and where it is at
 * a time from the contact, metres along the line from the contact point.
 */
interface IStrikeProfile {
  before: number;
  after: number;
  along(fromContact: number): number;
}

/*
 * A strike whose speed peaks at the contact: a minimum-jerk speed rise from
 * rest over `rise` seconds, which covers half the speed times the rise, and the
 * same fall to rest over the follow-through.
 */
function peaked(speed: number, rise: number, follow: number): IStrikeProfile {
  const fall: number = (2 * follow) / speed;
  return {
    before: rise,
    after: fall,
    along: (t: number): number => {
      if (t <= -rise) return (-speed * rise) / 2;
      if (t <= 0)
        return -(speed * rise) / 2 + speed * rise * risen((t + rise) / rise);
      if (t <= fall) return speed * fall * (t / fall - risen(t / fall));
      return follow;
    },
  };
}

/*
 * A strike that lands past its peak: one minimum-jerk unit of length `D` over
 * `T` seconds, whose speed `30 u^2 (1 - u)^2 D / T` peaks at `1.875 D / T`, the
 * contact speed over the impact share, and falls to the impact share of it at
 * `u_c = (1 + sqrt(1 - sqrt(impact))) / 2`, where `16 u^2 (1 - u)^2` is the
 * share. The unit's rest of the way past the contact is the follow-through, so
 * `D = follow / (1 - s(u_c))` and `T = 1.875 D impact / speed`.
 */
function landed(speed: number, impact: number, follow: number): IStrikeProfile {
  if (!(impact > 0 && impact <= 1))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "impact",
      value: impact,
      feasible: { kind: "range", minimum: 0, maximum: 1, unit: "" },
      reason: "the contact speed is a share of the peak above 0 and at most 1",
      fix: "state the share of the peak speed the strike lands at, such as 0.78 for a punch",
    });
  if (!(follow > 0))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "follow",
      value: follow,
      feasible: { kind: "range", minimum: 0, maximum: Infinity, unit: "m" },
      reason:
        "a strike landing past its peak still moves at the contact, so it travels on past it",
      fix: "state a positive follow-through",
    });
  const contact: number = (1 + Math.sqrt(1 - Math.sqrt(impact))) / 2;
  const covered: number =
    AutoMovieEngineMotionSampling.minimumJerkShare(contact);
  const length: number = follow / (1 - covered);
  const duration: number = (1.875 * length * impact) / speed;
  return {
    before: contact * duration,
    after: (1 - contact) * duration,
    along: (t: number): number =>
      length *
      (AutoMovieEngineMotionSampling.minimumJerkShare(contact + t / duration) -
        covered),
  };
}

/*
 * The reach refusal at prepare: every goal stage no lean was offered for,
 * measured at its arrival on the posture beneath it (the stack's posture so
 * far, the target read live on it), refused when it lies beyond the arm's
 * reach within its margin there. It reads nominal goals, so no refusal
 * depends on the seed.
 */
function judge(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanReach.IArm<string>,
  leans: readonly IAutoMovieMotionHumanAuthoring.ILean[],
  before: IAutoMovieMotionHumanPrimitive.Reader,
): void {
  const leaned: ReadonlySet<IAutoMovieMotionHumanEffectorGoal> = new Set(
    leans.map((lean: IAutoMovieMotionHumanAuthoring.ILean) => lean.goal),
  );
  props.stages.forEach(
    (stage: IAutoMovieMotionHumanReach.IStage<string>, i: number): void => {
      if (stage.type !== "goal" || leaned.has(stage.goal)) return;
      const at: number = props.phases.at(stage.at);
      const reach: IAutoMovieMotionHumanReach.IMeasured = measured(
        context,
        {
          limb: `${props.side}Arm`,
          side: props.side,
          target: stage.goal.target,
          seconds: at,
          effector: stage.goal.effector,
          ...(stage.goal.margin === undefined
            ? {}
            : { margin: stage.goal.margin }),
        },
        [],
        before,
      );
      if (reach.slack < 0) {
        const point: IAutoMovieVector3 = AutoMovieMotionHumanFrame.at(context, {
          target: stage.goal.target,
          seconds: at,
          before: (seconds: number) => before(seconds),
        }).position;
        const shoulder: IAutoMovieVector3 = checkHumanReach(
          context.body,
          before(at),
          `${props.side}Arm`,
          point,
        ).root;
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: `stages[${i}].goal.target`,
          value: reach.distance,
          feasible: {
            kind: "range",
            minimum: 0,
            maximum: reach.reach,
            unit: "m",
          },
          reason: `stage ${i} ("${stage.at}"): on the posture beneath it at ${at} s, the ${props.side} arm reaches ${mm(reach.reach)} mm from the shoulder at ${place(shoulder)} within its margin and the target at ${place(point)} lies ${mm(reach.distance)} mm away`,
          fix: "bring the target nearer, move the body nearer in the act, or offer the goal to a lean",
        });
      }
    },
  );
}

/*
 * A traced path's point farthest from the arm's shoulder on the entry posture,
 * at the larger size a pass can be drawn at, as a goal on the path's frame.
 */
function farthest(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  trace: ITraced,
): IAutoMovieMotionHumanEffectorGoal {
  let best: IAutoMovieVector3 = trace.points[0]!;
  let distance: number = -Infinity;
  const frame: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(
    context,
    {
      target: trace.frame,
      seconds: trace.at,
    },
  );
  for (const point of trace.points) {
    const world: IAutoMovieVector3 = humanTracePlace(frame, point);
    const d: number = checkHumanReach(
      context.body,
      context.entry.posture,
      `${side}Arm`,
      world,
    ).distance;
    if (d > distance) {
      distance = d;
      best = point;
    }
  }
  return {
    effector: trace.effector,
    target: {
      type: "offset",
      of: trace.frame,
      transform: {
        position: best,
        rotation: AutoMovieEngineQuaternion.identity(),
      },
    },
  };
}

/*
 * A traced path's distinct points at both sizes a pass can be drawn at, each
 * as a goal on the path's frame: the goals the act's lean keeps within reach.
 */
function pointsOf(trace: ITraced): IAutoMovieMotionHumanEffectorGoal[] {
  const seen: Set<string> = new Set();
  const out: IAutoMovieMotionHumanEffectorGoal[] = [];
  for (const point of trace.points) {
    const key: string = `${point.x},${point.y},${point.z}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      effector: trace.effector,
      target: {
        type: "offset",
        of: trace.frame,
        transform: {
          position: point,
          rotation: AutoMovieEngineQuaternion.identity(),
        },
      },
    });
  }
  return out;
}

/*
 * A world point for a refusal's reason, millimetres: `(x, y, z) mm`.
 */
function place(point: IAutoMovieVector3): string {
  return `(${mm(point.x)}, ${mm(point.y)}, ${mm(point.z)}) mm`;
}

/*
 * The reach refusal of every trace stage at prepare: each point of the path,
 * at the smallest and the largest size a pass can be drawn at, measured from
 * the shoulder on the posture beneath the stage's opening, the frame read
 * there, against the arm's full reach to the effector. A point beyond it
 * refuses, so no refusal depends on the seed.
 */
function judgeTraces(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  traces: readonly ITraced[],
  before: IAutoMovieMotionHumanPrimitive.Reader,
): void {
  for (const trace of traces)
    trace.points.forEach((point: IAutoMovieVector3, index: number): void => {
      const k: number = index % trace.count;
      const reach: IAutoMovieMotionHumanReach.IMeasured = measured(
        context,
        {
          limb: `${side}Arm`,
          side,
          target: {
            type: "offset",
            of: trace.frame,
            transform: {
              position: point,
              rotation: AutoMovieEngineQuaternion.identity(),
            },
          },
          seconds: trace.at,
          effector: trace.effector,
          margin: { type: "share", share: 1 },
        },
        [],
        before,
      );
      if (reach.slack < 0)
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: `stages[${trace.index}].path.points[${k}]`,
          value: reach.distance,
          feasible: {
            kind: "range",
            minimum: 0,
            maximum: reach.reach,
            unit: "m",
          },
          reason: `on the posture beneath it at ${trace.at} s, point ${k} lies up to ${mm(reach.distance)} mm from the ${side} shoulder over the sizes a pass may be drawn at, beyond the arm's ${mm(reach.reach)} mm`,
          fix: "move the path or the performer nearer, so every point is within the arm's reach at the path's smallest and largest drawn size",
        });
    });
}

/*
 * `measure` with its defaults' uses recorded, on the entry posture, or on the
 * posture beneath at the second when the stack's posture so far is given.
 */
function measured(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanReach.IMeasure,
  uses: IAutoMovieMotionHumanDefault.IUse[],
  before?: IAutoMovieMotionHumanPrimitive.Reader,
): IAutoMovieMotionHumanReach.IMeasured {
  const arm: boolean = props.limb === "leftArm" || props.limb === "rightArm";
  const posture: IAutoMovieMotionHumanPosture =
    before === undefined ? context.entry.posture : before(props.seconds);
  const target: IAutoMovieVector3 = AutoMovieMotionHumanFrame.at(context, {
    target: props.target,
    seconds: props.seconds,
    ...(before === undefined
      ? {}
      : { before: (seconds: number) => before(seconds) }),
  }).position;
  const margin: IAutoMovieMotionGoal.IMargin = props.margin ?? {
    type: "bend",
    least: defaulted(context, "reach.margin", uses),
  };
  const upper: number = arm
    ? context.body.measure.upperArm
    : context.body.measure.thigh;
  const lower: number = arm
    ? context.body.measure.forearm
    : context.body.measure.shank;
  // A middle joint (an elbow, a knee) lies on the sphere of the upper
  // segment's length about the root, the end joint folded behind it; a point
  // along the distal segment (a forearm's, a shin's) reaches as a limb whose
  // distal segment ends there.
  const share: number | undefined = distalShare(props.effector);
  const reach: number =
    share === undefined
      ? marginReach(margin, upper, lower) + effectorExtent(context, props)
      : share === 0
        ? upper
        : marginReach(margin, upper, share * lower);
  const check: IAutoMovieMotionHumanReach.ICheck = checkHumanReach(
    context.body,
    posture,
    props.limb,
    target,
  );
  const slack: number = reach - check.distance;
  const travel: number = AutoMovieEngineVector3.length(
    AutoMovieEngineVector3.subtract(target, effectorAtEntry(context, props)),
  );
  if (slack >= 0 || !arm)
    return {
      distance: check.distance,
      reach,
      slack,
      lean: 0,
      step: slack >= 0 ? 0 : -slack,
      travel,
    };
  const limit: number = defaulted(context, "reach.lean", uses);
  function short(pitch: number): number {
    return (
      checkHumanReach(
        context.body,
        humanTrunkPoseTip(context.body, posture, pitch, 0),
        props.limb,
        target,
      ).distance - reach
    );
  }
  const left: number = short(limit);
  if (left > 0)
    return {
      distance: check.distance,
      reach,
      slack,
      lean: limit,
      step: left,
      travel,
    };
  let low: number = 0;
  let high: number = limit;
  while (high - low > 0.01) {
    const middle: number = (low + high) / 2;
    if (short(middle) <= 0) high = middle;
    else low = middle;
  }
  return {
    distance: check.distance,
    reach,
    slack,
    lean: high,
    step: 0,
    travel,
  };
}

/*
 * The distance a margin lets a two-segment limb's root and end joint lie
 * apart: a share of the segments' length, or the middle joint flexed at least
 * the least, by the law of cosines.
 */
function marginReach(
  margin: IAutoMovieMotionGoal.IMargin,
  upper: number,
  lower: number,
): number {
  if (margin.type === "share") return margin.share * (upper + lower);
  const flexion: number = (margin.least * Math.PI) / 180;
  return Math.sqrt(
    upper * upper + lower * lower + 2 * upper * lower * Math.cos(flexion),
  );
}

/*
 * Run a planning step with its refusals' axes prefixed by an arm's key.
 */
function prefixed<T>(prefix: string, run: () => T): T {
  try {
    return run();
  } catch (error) {
    if (error instanceof AutoMovieMotionHumanRefusal)
      throw new AutoMovieMotionHumanRefusal({
        kind: error.kind,
        axis: `${prefix}${error.axis}`,
        value: error.value,
        feasible: error.feasible,
        reason: error.reason,
        fix: error.fix,
      });
    throw error;
  }
}

/*
 * The effector's distance from the limb's end joint: a hand surface's from
 * the wrist (the palm when unnamed), a held or worn point's from the arm's
 * wrist at the entry, a sole point's from the ankle.
 */
function effectorExtent(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanReach.IMeasure,
): number {
  const arm: boolean = props.limb === "leftArm" || props.limb === "rightArm";
  const effector: IAutoMovieMotionHumanEffector | undefined = props.effector;
  if (arm && (effector?.type === "held" || effector?.type === "worn"))
    return AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(
        effectorAtEntry(context, props),
        handAtEntry(context, props.side).position,
      ),
    );
  if (arm)
    return AutoMovieEngineVector3.length(
      HumanHand.offset(
        context.body,
        props.side,
        effector?.type === "hand" ? (effector.surface ?? "palm") : "palm",
        "relaxed",
      ).point,
    );
  const point: NonNullable<IAutoMovieMotionHumanEffectorFoot["point"]> =
    effector?.type === "foot" ? (effector.point ?? "sole") : "sole";
  return AutoMovieEngineVector3.length(
    context.body.surfaces.sockets[socketName(point, props.side)].point,
  );
}

/*
 * Where along the distal segment an effector lies, from the middle joint (0)
 * to the end joint (1): 0 for an elbow or a knee, the forearm's or the shin's
 * share (0.5 and 0.7 when absent, as the effectors state); none for an end
 * effector (a hand surface, a foot point, a held or worn prop's point).
 */
function distalShare(
  effector: IAutoMovieMotionHumanEffector | undefined,
): number | undefined {
  if (effector?.type === "elbow" || effector?.type === "knee") return 0;
  if (effector?.type === "forearm") return effector.at ?? 0.5;
  if (effector?.type === "shin") return effector.at ?? 0.7;
  return undefined;
}

/*
 * Where the effector stands on the entry posture, world metres.
 */
function effectorAtEntry(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanReach.IMeasure,
): IAutoMovieVector3 {
  const arm: boolean = props.limb === "leftArm" || props.limb === "rightArm";
  const effector: IAutoMovieMotionHumanEffector | undefined = props.effector;
  const share: number | undefined = distalShare(effector);
  if (share !== undefined)
    return AutoMovieMotionHumanFrame.at(context, {
      target: {
        type: "segment",
        link: arm ? `${props.side}LowerArm` : `${props.side}LowerLeg`,
        share,
      },
      seconds: 0,
    }).position;
  if (arm && (effector?.type === "held" || effector?.type === "worn"))
    return AutoMovieMotionHumanFrame.at(context, {
      target:
        effector.site === undefined
          ? { type: "root", entity: effector.prop }
          : { type: "site", entity: effector.prop, site: effector.site },
      seconds: 0,
    }).position;
  if (arm) {
    const surface: IAutoMovieMotionHumanHand.Surface =
      effector?.type === "hand" ? (effector.surface ?? "palm") : "palm";
    const hand: IAutoMovieRigidTransform = handAtEntry(context, props.side);
    return AutoMovieEngineVector3.add(
      hand.position,
      AutoMovieEngineQuaternion.rotateVector(
        hand.rotation,
        HumanHand.offset(context.body, props.side, surface, "relaxed").point,
      ),
    );
  }
  const point: NonNullable<IAutoMovieMotionHumanEffectorFoot["point"]> =
    effector?.type === "foot" ? (effector.point ?? "sole") : "sole";
  const foot: IAutoMovieRigidTransform = {
    position: context.entry.feet[props.side].ankle,
    rotation: context.entry.feet[props.side].rotation,
  };
  return AutoMovieEngineVector3.add(
    foot.position,
    AutoMovieEngineQuaternion.rotateVector(
      foot.rotation,
      context.body.surfaces.sockets[socketName(point, props.side)].point,
    ),
  );
}

/*
 * A foot point's sole socket name on a side.
 */
function socketName(
  point: NonNullable<IAutoMovieMotionHumanEffectorFoot["point"]>,
  side: AutoMovieHumanSide,
): AutoMovieHumanoidSocket {
  return side === "left" ? `${point}Left` : `${point}Right`;
}

/*
 * The hand bone's world frame on the entry pose.
 */
function handAtEntry(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
): IAutoMovieRigidTransform {
  const name: AutoMovieHumanoidBone = `${side}Hand`;
  const bone: IAutoMovieResolvedBone = poseBones(
    context.body,
    context.entry.pose,
    undefined,
    new Set([name]),
  ).get(name)!;
  return { position: bone.worldPosition, rotation: bone.worldRotation };
}

/*
 * A hand goal moved to the other hand: its surface kept, its side replaced.
 */
function sided(
  goal: IAutoMovieMotionHumanEffectorGoal,
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanEffectorGoal {
  return goal.effector.type === "hand"
    ? { ...goal, effector: { ...goal.effector, side } }
    : goal;
}

/*
 * The bone of the other arm an arm's goal stages ride, or none: a site or a
 * link of the performer's own other arm.
 */
function ridden(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanReach.IArm<string>,
  other: AutoMovieHumanSide,
): AutoMovieHumanoidBone | undefined {
  const bones: readonly AutoMovieHumanoidBone[] = [
    `${other}Shoulder`,
    `${other}UpperArm`,
    `${other}LowerArm`,
    `${other}Hand`,
  ];
  for (const stage of props.stages) {
    if (stage.type !== "goal") continue;
    const bone: AutoMovieHumanoidBone | undefined = humanReachTrajectoryOwn(
      context,
      stage.goal.target,
    );
    if (bone !== undefined && bones.includes(bone)) return bone;
  }
  return undefined;
}

/*
 * The planner group both arms share (`AutoMovieMotionHumanReach.both`): one
 * problem for hands that meet, or each arm beside the other.
 */
interface IGroup {
  kind: "together" | "beside";
  plan: IAutoMovieMotionHumanArmPlanned.ITogether;
}

/*
 * Whether both arms have a goal on one named place of the body (clasped
 * hands, both hands behind the head), where the hands meet.
 */
function sharedPlace(
  left: IAutoMovieMotionHumanReach.IArm<string>,
  right: IAutoMovieMotionHumanReach.IArm<string>,
): boolean {
  function places(arm: IAutoMovieMotionHumanReach.IArm<string>): Set<string> {
    const out: Set<string> = new Set();
    for (const stage of arm.stages) {
      if (stage.type !== "goal") continue;
      let target: IAutoMovieMotionFrameTarget = stage.goal.target;
      while (target.type === "offset") target = target.of;
      if (target.type === "place") out.add(target.name);
    }
    return out;
  }
  const mine: Set<string> = places(left);
  for (const name of places(right)) if (mine.has(name)) return true;
  return false;
}

/*
 * Parts merged into one: every list concatenated in order.
 */
function merge(
  parts: readonly IAutoMovieMotionHumanAuthoring.IPart[],
): IAutoMovieMotionHumanAuthoring.IPart {
  return {
    primitives: parts.flatMap((p) => p.primitives),
    modifiers: parts.flatMap((p) => p.modifiers),
    events: parts.flatMap((p) => p.events),
    claims: parts.flatMap((p) => p.claims),
    defaults: parts.flatMap((p) => p.defaults),
    leans: parts.flatMap((p) => p.leans),
    attachments: parts.flatMap((p) => p.attachments),
    variations: parts.flatMap((p) => p.variations ?? []),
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
  const valued: IAutoMovieMotionHumanDefault.IValued =
    AutoMovieMotionHumanDefaults.value(context, { key });
  uses.push(valued.use);
  return typeof valued.value === "number" ? valued.value : 0;
}
