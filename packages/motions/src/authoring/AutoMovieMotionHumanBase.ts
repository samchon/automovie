import {
  AutoMovieEngineGravity,
  AutoMovieEngineMotionFrame,
  AutoMovieEngineMotionRide,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionCycle,
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionFrameTargetSurface,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanCrawl,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanEffectorPelvis,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanGait,
  IAutoMovieMotionHumanPerformanceAim,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanSupport,
  IAutoMovieMotionHumanWalkGait,
  IAutoMovieMotionHumanWalkParams,
  IAutoMovieMotionRide,
  IAutoMovieMotionTarget,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { crabWalkClock } from "../compose/floor/crabWalkClock";
import { motionHumanCrabWalk } from "../compose/floor/motionHumanCrabWalk";
import { motionHumanCrawl } from "../compose/floor/motionHumanCrawl";
import { motionHumanGetUp } from "../compose/floor/motionHumanGetUp";
import { motionHumanLieDown } from "../compose/floor/motionHumanLieDown";
import { motionHumanLieOn } from "../compose/floor/motionHumanLieOn";
import { motionHumanRoll } from "../compose/floor/motionHumanRoll";
import { hangBraced } from "../compose/locomotion/hangBraced";
import { run as runLaw } from "../compose/locomotion/run";
import { walk as walkLaw } from "../compose/locomotion/walk";
import { prepareHumanJointTrack } from "../compose/prepared/prepareHumanJointTrack";
import { prepareHumanPart } from "../compose/prepared/prepareHumanPart";
import { prepareHumanRootTrack } from "../compose/prepared/prepareHumanRootTrack";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { HumanMinimumJerkSpline } from "../posture/internal/HumanMinimumJerkSpline";
import { HumanQuinticSegment } from "../posture/internal/HumanQuinticSegment";
import { humanPostureHeading } from "../posture/internal/humanPostureHeading";
import { mixHumanPosture } from "../posture/internal/mixHumanPosture";
import { poseBones } from "../posture/internal/poseBones";
import { resolveHumanPosture } from "../posture/internal/resolveHumanPosture";
import { AutoMovieMotionHumanDefaults } from "./AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanFrame } from "./AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanStep } from "./AutoMovieMotionHumanStep";
import { humanFrameScope } from "./internal/humanFrameScope";
import { pendingAuthoringMember } from "./internal/pendingAuthoringMember";
import { planHangBraced } from "../compose/locomotion/hangBraced";
import { planSupport } from "../compose/locomotion/support";
import { planHumanRoll } from "../compose/floor/motionHumanRoll";
import { crabWalkClockCycles } from "../compose/floor/crabWalkClock";
import { planHumanCrabWalk } from "../compose/floor/motionHumanCrabWalk";
import { walkWalking } from "../compose/locomotion/walk";
import { humanPostureHeadingAngles } from "../posture/internal/humanPostureHeading";
import { prepareStand } from "../compose/locomotion/prepareStand";

/**
 * What carries the body during an act: the whole-body motion every channel
 * keeps when the act's parts leave it unclaimed.
 *
 * Every act names exactly one base as its `base`, and the base lasts the act's
 * phases (`IAutoMovieMotionHumanPhases.duration`). The parts (a reach, a lean,
 * a step) are layered over it by `AutoMovieMotionHumanAuthoring.act`. Choose
 * the base by what carries the body:
 *
 * - `entered`: whatever the body was entered on, held as it is; the default when
 *   the act changes nothing about the base, and the only base under an overlay
 *   (a gesture performed while walking);
 * - `stand`, `seat`, `kneel`, `lie`: the same, but refused when the body is on
 *   another base, so an act that needs a seated body cannot run on a standing
 *   one by accident; `stand` also lets a standing body settle and sway;
 * - `settle`: a whole posture reached over a window in a frame that may move
 *   (draped over a saddle, lifted over a carrier);
 * - `ride`: carried by a site that moves (a saddle, a seat, a deck);
 * - `hang`: carried by hand and foot holds (a ladder, a rope, a wall);
 * - `travel`: carried across the floor by the feet, walking or running a route in
 *   whole steps between two instants (measure it first with `route`);
 * - `lieDown`, `getUp`: the transitions between standing and the floor, as the
 *   base of an act that goes down to the floor or rises from it.
 *
 * Apart from `lieDown` and `getUp`, a base carries the body; it does not change
 * what carries it. Sitting down and kneeling are actions of their own: perform
 * one before the act, then build the act on the base it ends on.
 *
 * The example keeps whatever the performer stands, sits or kneels on while an
 * arm part moves, then the same act refused unless the performer is seated.
 *
 * @example
 *   const phases = AutoMovieMotionHumanPhases.of(context, {
 *     approach: 0.6,
 *     hold: 0.4,
 *   });
 *   const anywhere = AutoMovieMotionHumanBase.entered(context, { phases });
 *   const seated = AutoMovieMotionHumanBase.seat(context, { phases });
 */
export namespace AutoMovieMotionHumanBase {
  /**
   * The crab walk's timing and shape (`crabWalk`): `SETTLE`, the seconds the
   * body takes to settle onto its four supports; `STRIDE`, a stride's length
   * in statures; `CYCLE`, one stride cycle's seconds; `SKIN`, how far above
   * the floor a planted palm's surface lies, metres; `LIFT`, how high a
   * swinging hand or foot lifts, metres; `SHAPES`, the trunk's pitch and arch
   * and the neck's angle over the supports, degrees, `plain` and `backbend`.
   * Read them for a law that times or shapes its own phases on a crab walk.
   */
  export const CRAB: IAutoMovieMotionHumanBase.ICrab = {
    get SETTLE(): number {
      return crabWalkClock.SETTLE;
    },
    get STRIDE(): number {
      return crabWalkClock.STRIDE;
    },
    get CYCLE(): number {
      return crabWalkClock.CYCLE;
    },
    get SKIN(): number {
      return motionHumanCrabWalk.SKIN;
    },
    get LIFT(): number {
      return crabWalkClock.LIFT;
    },
    get SHAPES(): IAutoMovieMotionHumanBase.ICrab["SHAPES"] {
      return motionHumanCrabWalk.SHAPES;
    },
  };

  /**
   * The floor roll's tuck and timing (`roll`): `TUCK`, the tuck's clinical
   * joint angles by bone, degrees (trunk, head, legs and arms); `CROUCH`, the
   * seconds to crouch into the tuck and to rise from it; `TURN`, the seconds
   * the turn takes; `SAMPLES`, how many samples of the turn the root's travel
   * is integrated over. Read them for a law that keys its own phases on a roll
   * (provisional angles and seconds, as `roll` states).
   */
  export const ROLL: IAutoMovieMotionHumanBase.IRollTuck = {
    get TUCK(): IAutoMovieMotionHumanBase.IRollTuck["TUCK"] {
      return motionHumanRoll.TUCK;
    },
    get CROUCH(): number {
      return motionHumanRoll.CROUCH;
    },
    get TURN(): number {
      return motionHumanRoll.TURN;
    },
    get SAMPLES(): number {
      return motionHumanRoll.SAMPLES;
    },
  };

  /**
   * Keep the body exactly as it was entered, on whatever carries it, for the
   * whole act.
   *
   * Use it when the act changes nothing about the base and needs no check of
   * it: a gesture, a look, a hand's task. For a body that should settle into
   * quiet standing and sway, use `stand`; to refuse an act entered on the wrong
   * base, use `stand`, `seat`, `kneel` or `lie`.
   *
   * Inputs: `phases`, the act's phases; the base lasts their duration.
   *
   * Result: under an overlay, a part with no track and no contact, so the
   * carrier's motion beneath (the walk a gesture rides on) keeps every channel
   * the act's parts leave. Otherwise the entry's displayed pose held still:
   * one root track and one joint track per joint of that pose, each a single
   * key at 0 s written over the whole act, and every support the body rested
   * on at the entry (the feet, the seat, a knee, a hand on a rail) open as a
   * contact window over the whole act. No event, no defaults.
   *
   * Refusals: none.
   *
   * Variation: none; the entry decides everything.
   *
   * Source: the entry state the performance hands over, held as a constant
   * track (ozz-animation `744eb9d`, MIT, `runtime/animation.h`: a track of
   * one key holds its value).
   *
   * @param context The occurrence's context.
   * @param props The act's phases.
   * @returns The base, as data.
   */
  export function entered(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBase.IProps<string>,
  ): IAutoMovieMotionHumanPreparedPart {
    if (context.carrier !== undefined) return prepareHumanPart({});
    const duration: number = props.phases.duration;
    const pose: IAutoMoviePose = context.entry.pose;
    // A displayed pose with no root stands at the entry posture's root and
    // heading, the frame the evaluator places a posture in.
    const root: IAutoMovieRigidTransform =
      pose.root === null
        ? {
            position: context.entry.posture.root,
            rotation: humanPostureHeading(context.entry.posture),
          }
        : { position: pose.root.translation, rotation: pose.root.rotation };
    return prepareHumanPart({
      tracks: [
        prepareHumanRootTrack({
          from: 0,
          to: duration,
          position: [{ type: "stop", time: 0, value: root.position }],
          rotation: [{ type: "stop", time: 0, value: root.rotation }],
        }),
        ...pose.joints.map(
          (joint: IAutoMovieJointPose): IAutoMovieMotionHumanPreparedJoint =>
            prepareHumanJointTrack({
              from: 0,
              to: duration,
              bone: joint.bone,
              angles: [
                {
                  type: "stop",
                  time: 0,
                  value: {
                    x: joint.flexion ?? 0,
                    y: joint.abduction ?? 0,
                    z: joint.twist ?? 0,
                  },
                },
              ],
              blend: "replace",
            }),
        ),
      ],
      contacts: context.entry.supports.map(
        (
          support: IAutoMovieMotionHumanEntryState.ISupport,
        ): IAutoMovieMotionHumanPreparedContact => ({
          ...support,
          from: 0,
          to: 1,
        }),
      ),
    });
  }

  /**
   * Sit down from standing onto a seat.
   *
   * The working feet set first, the seat bones touch at `at.contact`, the body
   * settles by `at.seated`; with `legs: "crossed"` the left ankle crosses over
   * after. A high or astride seat is mounted. Read the phase lengths from
   * `measureSit`. For a body already seated use `seat`; to rise, `standUp`.
   *
   * Result: the base plan; contact windows on the feet throughout, the seat
   * bones from `at.contact`, and the back and armrests as declared; it declares
   * the `seated` base.
   *
   * Modeled on Unity `Animator.MatchTarget`, which lands a body part (the seat bones) on a target at a normalized time.
   *
   * Skill and seed change nothing here.
   *
   * @param context The occurrence's context.
   * @param props The phases, instants, seat, back and legs.
   * @returns The base plan.
   * @throws {AutoMovieMotionHumanRefusal} `affordance` (axis `back`) for a lean
   *   on a seat without a backrest: sit `upright`; `base` (axis `seat`) for a
   *   seat facing too far from the body: face it first; `parameter` (axis
   *   `seat`) for a seat outside the sittable height range: use a seat in the
   *   stated range; `reach` (axis `seat`) for a seat out of reach: approach it
   *   first.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function sitDown<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBase.ISitDown<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return pendingAuthoringMember(
      "AutoMovieMotionHumanBase.sitDown",
      [context, props],
    );
  }

  /**
   * Read how long sitting down takes for this body on a seat.
   *
   * The lengths scale with the body's size (Froude scaling, Alexander 1984).
   * Use them to author `sitDown`'s phases. No refusal.
   *
   * Modeled on Unity `Animator.MatchTarget`'s normalized start and end times, given here in seconds.
   *
   * Skill and seed change nothing here.
   *
   * @param context The occurrence's context.
   * @param props The seat and the manner.
   * @returns The lengths.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function measureSit(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBase.IMeasureSit,
  ): IAutoMovieMotionHumanBase.ISitMeasure {
    return pendingAuthoringMember(
      "AutoMovieMotionHumanBase.measureSit",
      [context, props],
    );
  }

  /**
   * Stand up from a seat.
   *
   * The feet draw back, the trunk leans over them, the hands push off and
   * release, the seat bones leave at `at.seatOff` and the body stands by
   * `at.standing`. Read the lengths from `measureRise`.
   *
   * Result: the base plan; contact windows on the seat bones until
   * `at.seatOff`, the pushing palms, and the feet throughout; it declares the
   * `standing` base.
   *
   * Modeled on Unity `Animator.MatchTarget`, releasing the seat bones at `at.seatOff`.
   *
   * Skill and seed change nothing here.
   *
   * @param context The occurrence's context.
   * @param props The phases, instants, push and facing.
   * @returns The base plan.
   * @throws {AutoMovieMotionHumanRefusal} `base` (axis `base`) when the body is
   *   not entered seated: sit down first.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function standUp<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBase.IStandUp<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return pendingAuthoringMember(
      "AutoMovieMotionHumanBase.standUp",
      [context, props],
    );
  }

  /**
   * Read how long standing up from a seat takes for this body.
   *
   * The lengths scale with the body's size (Froude scaling, Alexander 1984).
   * No refusal.
   *
   * Modeled on Unity `Animator.MatchTarget`'s normalized times, given here in seconds.
   *
   * Skill and seed change nothing here.
   *
   * @param context The occurrence's context.
   * @param props The manner.
   * @returns The lengths.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function measureRise(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBase.IMeasureManner,
  ): IAutoMovieMotionHumanBase.IRiseMeasure {
    return pendingAuthoringMember(
      "AutoMovieMotionHumanBase.measureRise",
      [context, props],
    );
  }

  /**
   * Kneel down from standing, or rise from kneeling with `rise: true`.
   *
   * The leading knee touches at `at.contact`, the trailing one follows for
   * `knees: "both"`, and the body settles by `at.settled`; a hand braces on the
   * thigh or the floor when `hands` asks. Read the lengths from
   * `measureKneel`. For a body already kneeling use `kneel`.
   *
   * Result: the base plan; contact windows on the knees, feet and toes as they
   * bear and on a bracing hand; it declares the `kneeling` base, or `standing`
   * when rising.
   *
   * Modeled on Unity `Animator.MatchTarget` for the knee landing on its target.
   *
   * Skill and seed change nothing here.
   *
   * @param context The occurrence's context.
   * @param props The phases, instants, knees, lead, hands and place.
   * @returns The base plan.
   * @throws {AutoMovieMotionHumanRefusal} `base` (axis `base`) when the body is
   *   not entered standing (kneeling when rising): change what precedes it;
   *   `parameter` (axis `at`) for instants out of order: order them.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function kneelDown<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBase.IKneelDown<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return pendingAuthoringMember(
      "AutoMovieMotionHumanBase.kneelDown",
      [context, props],
    );
  }

  /**
   * Read how long kneeling down takes for this body.
   *
   * The lengths scale with the body's size (Froude scaling, Alexander 1984).
   * No refusal.
   *
   * Modeled on Unity `Animator.MatchTarget`'s normalized times, given here in seconds.
   *
   * Skill and seed change nothing here.
   *
   * @param context The occurrence's context.
   * @param props The knees and the manner.
   * @returns The lengths.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function measureKneel(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBase.IMeasureKneel,
  ): IAutoMovieMotionHumanBase.IKneelMeasure {
    return pendingAuthoringMember(
      "AutoMovieMotionHumanBase.measureKneel",
      [context, props],
    );
  }

  /**
   * Shift a seated body along its seat.
   *
   * The hands press, the seat bones lift at `at.seatOff`, move `by` metres
   * toward `side` and set down at `at.seatContact`.
   *
   * Result: the base plan; contact windows on the seat bones except while
   * lifted, and on the pressing palms.
   *
   * Modeled on Unity `Animator.MatchTarget` for the seat bones' new place on the seat.
   *
   * Skill and seed change nothing here.
   *
   * @param context The occurrence's context.
   * @param props The phases, instants, distance and side.
   * @returns The base plan.
   * @throws {AutoMovieMotionHumanRefusal} `base` (axis `base`) when not seated:
   *   sit down first; `parameter` (axis `at`) for instants out of order: order
   *   them; `parameter` (axis `by`) for a shift past the seat's edge, with the
   *   feasible range: shift less.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function scoot<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBase.IScoot<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return pendingAuthoringMember(
      "AutoMovieMotionHumanBase.scoot",
      [context, props],
    );
  }

  /**
   * Brace the body: a widened, lowered stance set by `at.set`, the palms on a
   * support when `target` names one, balance kept over the feet.
   *
   * Use it before an impact, a push or catching another body.
   *
   * Result: the base plan; contact windows on the feet and on the palms at the
   * target.
   *
   * Modeled on Final IK `GrounderFBBIK`, which lowers the pelvis over planted feet.
   *
   * Skill and seed change nothing here.
   *
   * @param context The occurrence's context.
   * @param props The phases, instant, kind and target.
   * @returns The base plan.
   * @throws {AutoMovieMotionHumanRefusal} `base` (axis `base`) when not entered
   *   standing: stand first; `reach` (axis `target`) for a target out of reach:
   *   move it nearer.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function brace<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBase.IBrace<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return pendingAuthoringMember(
      "AutoMovieMotionHumanBase.brace",
      [context, props],
    );
  }

  /**
   * Lower the body so a hand reaches a low target, by a stoop, a semi-squat or
   * a squat, deepest at `at.deepest` and back up by `at.end`.
   *
   * `strategy: "auto"` chooses by reach (Burgess-Limerick 2003). A free hand
   * braces on its thigh when `brace` names it. The hand's own goal is the
   * act's `AutoMovieMotionHumanReach` part.
   *
   * Result: the base plan; contact windows on the feet and a bracing palm.
   *
   * Modeled on Final IK `FullBodyBipedIK` with a hand effector and a pelvis lowered to reach it.
   *
   * Skill and seed change nothing here.
   *
   * @param context The occurrence's context.
   * @param props The phases, instants, goal, hand, strategy and brace.
   * @returns The base plan.
   * @throws {AutoMovieMotionHumanRefusal} `reach` (axis `goal`) when no
   *   strategy brings the hand down to the goal, with the reachable height:
   *   raise the goal.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function lower<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBase.ILower<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return pendingAuthoringMember(
      "AutoMovieMotionHumanBase.lower",
      [context, props],
    );
  }

  /**
   * Dip at the knees with both feet planted: the hips sink by `depth` metres
   * and rise again, as a curtsy dips.
   *
   * Result: the base plan; both feet planted.
   *
   * Modeled on Final IK `GrounderFBBIK`'s pelvis offset over planted feet.
   *
   * Skill and seed change nothing here.
   *
   * @param context The occurrence's context.
   * @param props The phases, instants and depth.
   * @returns The base plan.
   * @throws {AutoMovieMotionHumanRefusal} `base` (axis `base`) when not entered
   *   standing: stand first; `reach` (axis `depth`) for a depth the knees
   *   cannot take, with the feasible range: dip less.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function dip<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBase.IDip<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return pendingAuthoringMember(
      "AutoMovieMotionHumanBase.dip",
      [context, props],
    );
  }

  /**
   * Step the feet onto declared footfalls, in place or along a short trajectory.
   *
   * Each foot bears on its last target until it leaves, swings clear of the
   * floor and the other shank (or slides, with `slide`), and lands exactly on
   * its next target at its instant. The hips follow the bearing feet at the
   * height that keeps every leg within its length, lowered by `sink`; the
   * trunk stays upright; the arms are left to the act. Use it for dance steps,
   * ballet positions, tap, line dances, and beam or stilt walks.
   *
   * Result: the base plan; a plant per foot between its footfalls; an event at
   * each footfall instant.
   *
   * Modeled on Final IK `GrounderIK`, each foot planted on its footfall and the pelvis following.
   *
   * Skill and seed change nothing here.
   *
   * @param context The occurrence's context.
   * @param props The phases, window, footfalls, sink, lift and support.
   * @returns The base plan.
   * @throws {AutoMovieMotionHumanRefusal} `reach` (axis `steps[i].target`) for a
   *   footfall beyond the leg's reach from the hips: bring it nearer;
   *   `parameter` (axis `steps[i].at`) for footfalls out of order: order them.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function footwork<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBase.IFootwork<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return pendingAuthoringMember(
      "AutoMovieMotionHumanBase.footwork",
      [context, props],
    );
  }

  /**
   * Carry the body through the air along a route, as on a wire.
   *
   * The root follows the polyline by arc length on one minimum-jerk profile;
   * once the feet leave, the heading turns the short way onto the travel and
   * the feet lift heel first. With `land`, both feet plant where the route ends
   * at standing height.
   *
   * Result: the base plan; no support while flying, both feet planted after a
   * landing; it declares the `airborne` base, or `standing` after a landing.
   *
   * Modeled on arc-length path following, as three.js `Curve.getPointAt` reads a curve by distance.
   *
   * Skill and seed change nothing here.
   *
   * @param context The occurrence's context.
   * @param props The phases, route, window and landing.
   * @returns The base plan.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` (axis `route`) for fewer
   *   than two points: give at least two; `parameter` (axis `land`) for a
   *   landing whose end lies off standing height: end the route at it.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function fly<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBase.IFly<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return pendingAuthoringMember(
      "AutoMovieMotionHumanBase.fly",
      [context, props],
    );
  }

  /**
   * Sit on a seated partner's lap: the seat bones lowered onto the partner's
   * thighs (the place `lap` on the partner), the feet planted beside the
   * partner's, settled by `at.seated`.
   *
   * Result: the base plan; contact windows on the seat bones on the partner's
   * thighs and on the feet; it declares the `seated` base.
   *
   * Modeled on Unity `Animator.MatchTarget` for the seat bones landing on the partner's lap.
   *
   * Skill and seed change nothing here.
   *
   * @param context The occurrence's context.
   * @param props The phases, instants and partner.
   * @returns The base plan.
   * @todo Not implemented: the call throws until its body lands.
   * @throws {AutoMovieMotionHumanRefusal} `participant` (axis `partner`) for an
   *   absent partner: add it; `parameter` (axis `partner`) for a partner whose
   *   thighs are not near level (not seated): seat the partner first.
   */
  export function lap<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBase.ILap<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return pendingAuthoringMember(
      "AutoMovieMotionHumanBase.lap",
      [context, props],
    );
  }

  /**
   * Nestle a lying body against a partner.
   *
   * The body slides across its support until its `region` lies `gap` off the
   * partner's `partnerRegion`, then rides the partner's bone under that region,
   * so the contact holds as the partner breathes.
   *
   * Result: the base plan; the lying contacts kept, and a contact window on the
   * partner's region from `to`.
   *
   * Modeled on three.js `Object3D.attach`, which re-parents the settled body to the partner's bone.
   *
   * Skill and seed change nothing here.
   *
   * @param context The occurrence's context.
   * @param props The phases, partner, regions, gap and window.
   * @returns The base plan.
   * @throws {AutoMovieMotionHumanRefusal} `base` (axis `base`) when not lying:
   *   lie down first; `participant` (axis `partner`) for an absent partner:
   *   add it; `reach` (axis `region`) when the slide cannot close the gap on
   *   the support: lie nearer.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function nestle<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBase.INestle<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return pendingAuthoringMember(
      "AutoMovieMotionHumanBase.nestle",
      [context, props],
    );
  }

  /**
   * Stand quietly for the whole act: feet planted, the body settling upright
   * over them, the arms hanging relaxed, swaying slightly.
   *
   * Use it for any act performed standing in place (a talk, a look around, a
   * reach on the spot). To hold the entry posture exactly, with no settle and
   * no sway, use `entered`.
   *
   * Inputs: `phases`, the act's phases, which the base lasts; `sway`, the
   * sway's RMS in metres (0 stands still; skill-scaled when absent); `side`,
   * the side whose frame the side-to-side sway is signed in (right when
   * absent); `on`, the prop stood on, whose motion carries the stance (the prop
   * both entry feet stand on when absent).
   *
   * Result: the whole posture at every second. The feet keep the plants the
   * entry left (a foot not yet planted lands beside the other, turned out 7°).
   * Over the first 0.5 s the pelvis moves on a minimum-jerk trajectory to the
   * middle of the feet, 5 mm below full extension so the knees are not locked,
   * and the column comes upright, inclined slightly forward at the ankles. The
   * arms hang with 12° of elbow flexion, clear of the thighs. Both feet are
   * contact windows over the whole act. No event, no defaults.
   *
   * Refusals: `base` (axis `base`) when the body was entered neither standing
   * nor from the air; perform a stand or a rise before this act, or build it on
   * `entered`. A body entered from the air with no foot planted lands its feet
   * beside each other, and is refused `base` when its drop would land faster
   * than gravity; end the preceding action on the floor.
   *
   * Variation: the sway moves the root on two seeded smooth signals below 1 Hz,
   * side to side and front to back, with an RMS of 3 mm for an elite and 4.8 mm
   * for a novice; another seed sways along another path.
   *
   * Source: quiet-stance sway (Prieto et al. 1996), less sway with skill
   * (Perrin et al. 2002); the foot progression angle (Perry and Burnfield, Gait
   * Analysis, 2nd ed.); minimum-jerk motion (Flash and Hogan 1985).
   *
   * @param context The occurrence's context.
   * @param props The act's phases and the stance's sway, side and support.
   * @returns The base plan.
   * @throws {AutoMovieMotionHumanRefusal} `base`, as above; `parameter` on
   *   `sway` when it is negative.
   * @todo Returns a stateful part; its body must prepare an
   *   `IAutoMovieMotionHumanPreparedPart` and return that.
   */
  export function stand(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBase.IStand<string>,
  ): IAutoMovieMotionHumanActionPlan {
    // A body entered from the air lands its feet beside each other and
    // stands; the stance refuses a drop it would land faster than gravity.
    if (context.entry.base.kind !== "airborne") expect(context, "standing");
    // The stand law's own instants (its settle) are not the act's: a base
    // names no events, so the act's parts own every event name.
    return {
      ...prepareStand(
        {
          ...context,
          params: {
            ...(props.sway === undefined ? {} : { sway: props.sway }),
            ...(props.on === undefined ? {} : { on: { prop: props.on } }),
          },
        },
        props.side,
      )(props.phases.duration),
      events: [],
    };
  }

  /**
   * Stay seated for the whole act, exactly as the body sat down.
   *
   * Use it for any act performed seated (a drink at a table, typing, a talk on
   * a bench), so the act refuses a body that is not sitting. To sit down, use a
   * sitting action before the act. For a seat that moves (a saddle, a car
   * seat), use `ride`.
   *
   * Inputs: `phases`, the act's phases; the base lasts their duration.
   *
   * Result: the entry posture held as `entered` holds it, and an empty part
   * under an overlay. The supports it rested on (the seat bones, the feet, a
   * back, an armrest) stay open as contact windows over the whole act. No
   * event, no defaults.
   *
   * Refusals: `base` (axis `base`) when the body was not entered seated;
   * perform a sit before this act, or build it on `entered`.
   *
   * Variation: none; the entry decides everything.
   *
   * Source: the entry state the performance hands over.
   *
   * @param context The occurrence's context.
   * @param props The act's phases.
   * @returns The base, as data.
   * @throws {AutoMovieMotionHumanRefusal} `base`, as above.
   */
  export function seat(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBase.IProps<string>,
  ): IAutoMovieMotionHumanPreparedPart {
    expect(context, "seated");
    return entered(context, props);
  }

  /**
   * Stay kneeling for the whole act, exactly as the body knelt.
   *
   * Use it for any act performed on one or both knees (tying a shoe, tending a
   * fire, a proposal), so the act refuses a body that is not kneeling. To kneel
   * down, use a kneeling action before the act. For a squat on the feet, use
   * `entered` on the crouched body.
   *
   * Inputs: `phases`, the act's phases; the base lasts their duration.
   *
   * Result: the entry posture held as `entered` holds it, and an empty part
   * under an overlay. The knee or knees and the feet it rested on stay open
   * as contact windows over the whole act. No event, no defaults.
   *
   * Refusals: `base` (axis `base`) when the body was not entered kneeling;
   * perform a kneel before this act, or build it on `entered`.
   *
   * Variation: none; the entry decides everything.
   *
   * Source: the entry state the performance hands over.
   *
   * @param context The occurrence's context.
   * @param props The act's phases.
   * @returns The base, as data.
   * @throws {AutoMovieMotionHumanRefusal} `base`, as above.
   */
  export function kneel(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBase.IProps<string>,
  ): IAutoMovieMotionHumanPreparedPart {
    expect(context, "kneeling");
    return entered(context, props);
  }

  /**
   * Stay lying for the whole act, supine, prone or on a side, exactly as the
   * body lay down.
   *
   * Use it for any act performed lying (reading in bed, a sit-up's rest, a
   * wounded soldier's reach), so the act refuses a body that is not lying. To
   * lie down, use a lying action before the act. To roll over, use a turning
   * action; this base never changes the side the body lies on.
   *
   * Inputs: `phases`, the act's phases; the base lasts their duration.
   *
   * Result: the entry posture held as `entered` holds it, and an empty part
   * under an overlay. The surface the body lay on stays open as its contact
   * windows over the whole act. No event, no defaults.
   *
   * Refusals: `base` (axis `base`) when the body was not entered lying; perform
   * a lie down before this act, or build it on `entered`.
   *
   * Variation: none; the entry decides everything.
   *
   * Source: the entry state the performance hands over.
   *
   * @param context The occurrence's context.
   * @param props The act's phases.
   * @returns The base, as data.
   * @throws {AutoMovieMotionHumanRefusal} `base`, as above.
   */
  export function lie(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBase.IProps<string>,
  ): IAutoMovieMotionHumanPreparedPart {
    expect(context, "lying");
    return entered(context, props);
  }

  /**
   * Carry the body on something that moves under it: a rider on a saddle, a
   * driver or passenger on a seat, a person standing on a deck, a tread or two
   * horses' backs. The body keeps its place on the site and leans against the
   * site's starts, stops and turns.
   *
   * Use it as the base of any act performed on a moving carrier. For a seat
   * that does not move, use `seat`; for a body still settling into a pose on
   * the carrier (mounting, a lift), use `settle` first.
   *
   * Inputs:
   *
   * - `phases`: the act's phases; the base lasts their duration;
   * - `site`: the carrying site on its entity (a saddle's `seat`, a car's
   *   `driverSeat`, an escalator's `tread`);
   * - `posture`: how the body rests there: `seat` (the sitting bones), `astride`
   *   (the sitting bones and both thighs on the carrier's flanks), `stand`
   *   (both feet) or `hang` (no support of its own; the law's grips hold it);
   * - `share`: how much of the balance angle `atan(a_h / g)` against the site's
   *   horizontal acceleration the body leans by, from 0 (rigid) to 1 (full);
   *   the `ride.leanShare` default when absent;
   * - `attitude`: how much of the carrier's own pitch and roll since the start
   *   the body leans back against, from 0 (none, the default) to 1 (stays
   *   upright while the horse rears or the deck rolls);
   * - `average`: ride the site averaged over one stride of the carrier, so the
   *   body keeps level while the back rises and falls under it (absent: off);
   * - `feet`: each foot on its own moving site, the body carried at their
   *   midpoint, only with `stand`.
   *
   * Result: the base plan for the act's whole duration. It writes the whole
   * posture: the entry posture at its starting offset from the site, turned
   * about the site's contact point by the lean and the attitude response. Its
   * contact windows, over the whole act, are the sitting bones (`seat`), the
   * sitting bones and both thighs (`astride`), both feet each on its site
   * (`stand`), or none (`hang`). It reports no event, and the `ride.leanShare`
   * default's use when `share` is absent.
   *
   * Refusals:
   *
   * - `participant` (axis `average`): the carrier publishes no `stride` cycle;
   *   ride the site as it moves, or give the carrier a stride;
   * - `parameter` (axis `feet`): foot sites with a posture other than `stand`;
   *   use `stand`, or one site.
   *
   * Variation: none; the base is a pure function of the carrier's movement.
   *
   * Source: the inverted pendulum's balance angle under a support's
   * acceleration (d'Alembert); the stride-averaged seat after Pfau et al. 2009,
   * Science 325:289.
   *
   * @param context The occurrence's context.
   * @param props The phases, the site, the posture on it, the lean and attitude
   *   shares, the averaging and the foot sites.
   * @returns The base plan.
   * @throws {AutoMovieMotionHumanRefusal} `participant` or `parameter`, as
   *   above.
   * @throws {Error} When the context's scope has no such entity or site.
   * @todo Returns a stateful part; its body must prepare an
   *   `IAutoMovieMotionHumanPreparedPart` and return that.
   */
  export function ride(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBase.IRide<string>,
  ): IAutoMovieMotionHumanActionPlan {
    if (props.feet !== undefined && props.posture !== "stand")
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "feet",
        value: props.posture,
        reason: `two foot sites carry a standing body, not a ${props.posture} one`,
        fix: "use posture stand with feet, or ride one site without feet",
      });
    const scope: IAutoMovieMotionEntityReader.IScope = humanFrameScope(context);
    const carrier: (film: number) => IAutoMovieRigidTransform = rideFrame(
      context,
      scope,
      props,
    );
    const site: IAutoMovieRigidTransform = carrier(context.start);
    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
    // The root's frame in the site's frame at the start: site⁻¹ · root.
    const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      site.rotation,
    );
    const offset: IAutoMovieRigidTransform =
      AutoMovieEngineRigidTransform.relative(site, {
        position: entry.root,
        rotation: humanPostureHeading(entry),
      });
    // The lean share the law states, or the defaults table's, its use reported.
    const leaned: IAutoMovieMotionHumanDefault.INumbered | undefined =
      props.share === undefined
        ? AutoMovieMotionHumanDefaults.number(context, {
            key: "ride.leanShare",
          })
        : undefined;
    const share: number = props.share ?? leaned!.value;
    const h: number = AutoMovieEngineMotionFrame.STEP;
    return {
      duration: props.phases.duration,
      events: [],
      contacts: rideContacts(context, props),
      ...(leaned === undefined ? {} : { defaults: [leaned.use] }),
      posture: (seconds: number): IAutoMovieMotionHumanPosture => {
        // The carrying frame's motion by central differences of the pure
        // frame read, so an averaged or two-footed site differentiates alike.
        const film: number = context.start + seconds;
        const before: IAutoMovieRigidTransform = carrier(film - h);
        const now: IAutoMovieRigidTransform = carrier(film);
        const after: IAutoMovieRigidTransform = carrier(film + h);
        const sample: IAutoMovieMotionFrameSample = {
          transform: now,
          velocity: AutoMovieEngineVector3.scale(
            AutoMovieEngineVector3.subtract(after.position, before.position),
            1 / (2 * h),
          ),
          angularVelocity: { x: 0, y: 0, z: 0 },
          acceleration: AutoMovieEngineVector3.scale(
            AutoMovieEngineVector3.add(
              AutoMovieEngineVector3.subtract(after.position, now.position),
              AutoMovieEngineVector3.subtract(before.position, now.position),
            ),
            1 / (h * h),
          ),
        };
        const carried: IAutoMovieMotionRide.IResult =
          AutoMovieEngineMotionRide.base({
            site: sample,
            offset,
            share,
            gravity: AutoMovieEngineGravity.STANDARD,
          });
        // The seat response: the share of the site's tilt since the start the
        // body leans back against, the tilt being the turn of the world's up.
        const tilt: IAutoMovieQuaternion =
          props.attitude === undefined || props.attitude === 0
            ? IDENTITY_TURN
            : AutoMovieEngineQuaternion.slerp(
                IDENTITY_TURN,
                AutoMovieEngineQuaternion.inverse(
                  upTilt(
                    AutoMovieEngineQuaternion.multiply(now.rotation, inverse),
                  ),
                ),
                props.attitude,
              );
        const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
          tilt,
          carried.lean,
        );
        // The lean and the response pivot the body about the site's point.
        const pivot: IAutoMovieVector3 = now.position;
        const root: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          pivot,
          AutoMovieEngineQuaternion.rotateVector(
            turn,
            AutoMovieEngineVector3.subtract(carried.root.position, pivot),
          ),
        );
        return {
          ...entry,
          root,
          ...humanPostureHeadingAngles(
            AutoMovieEngineQuaternion.multiply(turn, carried.root.rotation),
          ),
        };
      },
    };
  }

  /**
   * Bring the whole body into a given posture over a window, in a frame that
   * may move, and keep it there: a body draped over a saddle, a carried body
   * lifted over its carrier's shoulder, a gymnast set down on a beam.
   *
   * Use it when the body ends in a posture you can state, held by something
   * else's motion. For a rider sitting on a moving seat, use `ride`; for holds
   * that carry the body from stance to stance, use `hang`; for one limb or the
   * trunk only, use that owner (`AutoMovieMotionHumanReach`,
   * `AutoMovieMotionHumanTrunk`, `AutoMovieMotionHumanPose`) over `entered`.
   *
   * Inputs:
   *
   * - `phases`: the act's phases; the base lasts their duration;
   * - `posture`: the posture to reach, expressed in `frame`: its root in the
   *   frame's metres, its yaw, pitch and roll composed after the frame's
   *   rotation, its joints as they are;
   * - `frame`: the frame the posture is expressed in, read live at every second,
   *   so a site on a moving entity carries the body with it;
   * - `via`: points the root passes through on the way, in order (absent: a
   *   direct trajectory);
   * - `before`: the body before the settle, read live at every second up to `to`
   *   (a body riding its bearer until it is set down); the entry posture held
   *   still when absent;
   * - `from`: the instant the body leaves that posture;
   * - `to`: the instant it holds the target posture, later than `from`.
   *
   * Result: the whole posture at every second. Before `from`, the posture
   * before the settle. Between `from` and `to` every joint blends from it to
   * the target by minimum-jerk progress, and the root follows a minimum-jerk
   * spline through its root at `from`, the via points and the target root at
   * `to`, at rest at both ends, the via points evenly spaced in time and each
   * read at its own second. Both ends are read live: the leaving posture's
   * movement since `from` fades out and the frame's movement since `to` fades
   * in by the same progress, so the body leaves a moving bearer without a jump
   * and meets the moving target exactly at `to`. From `to` the body rides the
   * frame. No contact windows: the commands that bear the body (a seat, a hold,
   * a bearing) declare theirs. No event, no defaults.
   *
   * Refusals: `parameter` (axis `to`) when `to` does not fall after `from`;
   * name a closing instant later than the opening one. A frame or via point
   * that cannot be read is refused as `AutoMovieMotionHumanFrame.at` refuses
   * it.
   *
   * Variation: none of its own; the via points are the law's places, which vary
   * as places do, and the window's length comes from the phases.
   *
   * Source: minimum-jerk motion and via-point splines (Flash and Hogan 1985); a
   * displacement map onto a moving target (Witkin and Popović 1995).
   *
   * @param context The occurrence's context.
   * @param props The phases, the target posture and its frame, the via points
   *   and the window.
   * @returns The base plan, lasting the phases' duration.
   * @throws {AutoMovieMotionHumanRefusal} `parameter`, as above.
   * @todo Returns a stateful part; its body must prepare an
   *   `IAutoMovieMotionHumanPreparedPart` and return that.
   */
  export function settle(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBase.ISettle<string>,
  ): IAutoMovieMotionHumanActionPlan {
    const from: number = props.phases.at(props.from);
    const to: number = props.phases.at(props.to);
    if (!(to > from))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "to",
        value: props.to,
        feasible: {
          kind: "range",
          minimum: from,
          maximum: null,
          unit: "s",
          open: "minimum",
        },
        reason: `the window closes at ${to.toFixed(3)} s, not after it opens at ${from.toFixed(3)} s`,
        fix: "name a closing instant later than the opening one",
      });
    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
    // The posture left from, live: the law's own `before`, or the entry held.
    function leaving(seconds: number): IAutoMovieMotionHumanPosture {
      return props.before === undefined ? entry : props.before(seconds);
    }
    const start: IAutoMovieMotionHumanPosture = leaving(from);
    function target(seconds: number): IAutoMovieMotionHumanPosture {
      return expressed(
        props.posture,
        AutoMovieMotionHumanFrame.at(context, { target: props.frame, seconds }),
      );
    }
    // The path is planned once, on the via points at their knot seconds and
    // the target where the frame holds it at `to`; later frame movement is a
    // displacement added on top, so preparation reads no sample.
    const via: readonly IAutoMovieMotionFrameTarget[] = props.via ?? [];
    const times: number[] = [from];
    const points: IAutoMovieVector3[] = [start.root];
    via.forEach((point: IAutoMovieMotionFrameTarget, i: number): void => {
      const seconds: number = from + ((i + 1) * (to - from)) / (via.length + 1);
      times.push(seconds);
      points.push(
        AutoMovieMotionHumanFrame.at(context, { target: point, seconds })
          .position,
      );
    });
    const landed: IAutoMovieMotionHumanPosture = target(to);
    times.push(to);
    points.push(landed.root);
    const coordinates: number[][] = points.map(
      (p: IAutoMovieVector3): number[] => [p.x, p.y, p.z],
    );
    const slopes: HumanMinimumJerkSpline.IDerivatives =
      HumanMinimumJerkSpline.derivatives(times, coordinates);
    const segments: HumanQuinticSegment.ISegment[] = times.slice(1).map(
      (end: number, i: number): HumanQuinticSegment.ISegment =>
        HumanQuinticSegment.prepare(
          {
            position: coordinates[i]!,
            velocity: slopes.velocities[i]!,
            acceleration: slopes.accelerations[i]!,
          },
          {
            position: coordinates[i + 1]!,
            velocity: slopes.velocities[i + 1]!,
            acceleration: slopes.accelerations[i + 1]!,
          },
          end - times[i]!,
        ),
    );
    function path(seconds: number): IAutoMovieVector3 {
      let i: number = 0;
      while (i < segments.length - 1 && seconds > times[i + 1]!) i += 1;
      const p: number[] = HumanQuinticSegment.position(
        segments[i]!,
        seconds - times[i]!,
      );
      return { x: p[0]!, y: p[1]!, z: p[2]! };
    }
    return {
      duration: props.phases.duration,
      events: [],
      contacts: [],
      posture: (seconds: number): IAutoMovieMotionHumanPosture => {
        if (seconds <= from) return leaving(seconds);
        const now: IAutoMovieMotionHumanPosture = target(seconds);
        if (seconds >= to) return now;
        const share: number = props.phases.share(props.from, props.to, seconds);
        const along: IAutoMovieVector3 = path(seconds);
        // Both ends are read live: the leaving posture's movement since `from`
        // fades out as the target's movement since `to` fades in.
        const left: IAutoMovieMotionHumanPosture = leaving(seconds);
        const fade: number = 1 - share;
        return {
          ...mixHumanPosture(left, now, share),
          root: {
            x:
              along.x +
              fade * (left.root.x - start.root.x) +
              share * (now.root.x - landed.root.x),
            y:
              along.y +
              fade * (left.root.y - start.root.y) +
              share * (now.root.y - landed.root.y),
            z:
              along.z +
              fade * (left.root.z - start.root.z) +
              share * (now.root.z - landed.root.z),
          },
        };
      },
    };
  }

  /**
   * Hang the body on its hand and foot holds and carry it from stance to
   * stance: climbing a ladder, a rope, a tree or a wall, crossing monkey bars
   * or a level rope, or moving a seated body to another seat through its feet
   * (a stand-pivot transfer, the pelvis bearing on each seat in turn). Each new
   * hold takes weight before the old one lets go.
   *
   * Use it as the base of any act whose holds carry the body's weight. For a
   * body that stands, sits or kneels, use `stand`, `seat` or `kneel`; for a
   * carrier that moves by itself, `ride`; for a body settling into one pose,
   * `settle`. The hands and feet need no grip or plant part of their own: the
   * holds place them.
   *
   * Inputs:
   *
   * - `phases`: the act's phases; the base lasts their duration;
   * - `stances`: the stances in order, at least one. Each is reached at its
   *   instant `at`; the move into it opens at the stance before's instant, or
   *   at the action's start for the first, and the last stance holds until the
   *   phases' end. Each stance lists its `holds`, at least one: a hand, a foot,
   *   a knee or the pelvis on a seat (`effector`) bearing on a `target`, which
   *   is a site of the entity that owns it (a rung, a rail, a branch, a rope's
   *   line), a frame offset from such a site (two hands a shoulder's width
   *   apart on one rung, a foot on a rung's crown), the floor under a point for
   *   a foot that has not left it, or a frame offset from that floor point (a
   *   starting block's plate inclined on the floor when no block is staged),
   *   whose origin the effector presses on along its +Y; a floor hold and its
   *   offset are read once, at the act's start. A hold's `kind` is `grip` (a
   *   hand closed on a handle; the default for a hand) or `bear` (pressed by
   *   the body's weight; the default otherwise), and `step` sets it down anew
   *   on the same place (a regrip). A stance may let limbs go `free`, `prefer`
   *   a posture its solve stays nearest (a hanging tuck), and `turn` its
   *   heading (a quarter turn to lie along a rope);
   * - `braced`: the holds belong to one rigid frame the hands brace on (a ladder,
   *   monkey bars, a wall), so every stance keeps the body's roll square to it
   *   and the pelvis centred over the holds (absent: off, for a rope or a
   *   branch that gives).
   *
   * Result: the base plan for the act's whole duration. It writes the whole
   * posture. Each stance is the static multi-contact posture nearest the one
   * before that puts every hold on its target within the joint ranges; a limb
   * that changes its hold lifts clear of both places, and the body moves
   * between stances on a minimum-jerk trajectory in joint space. Its contact
   * windows are the holds, each over the stances that keep it (a hand's `grip`,
   * a foot's or knee's plant). Its events are the stances' instants, which the
   * act reports from the phases.
   *
   * Refusals:
   *
   * - `parameter` (axis `stances`): no stance; give at least one stance with its
   *   holds;
   * - `parameter` (axis `stances[i].at`): an instant that does not fall after the
   *   one before; order the stances by their instants;
   * - `parameter` (axis `stances[i].holds`): a stance with no hold; give each
   *   stance at least one hold;
   * - `parameter` (axis `stances[i].holds[j].target`): a hold on the performer's
   *   own body; name the entity whose rung, rail, branch or rope the hold
   *   takes;
   * - `reach` (axis `stances`): a hold no posture within the joint ranges puts on
   *   its target within 10 mm; bring the holds within the body's reach of one
   *   another, or add a stance between.
   *
   * Variation: none; skill and seed change nothing here, and the phases carry
   * the performer's timing.
   *
   * Source: static multi-contact postures and transition stances (Bouyarmane
   * and Kheddar 2010; Escande, Kheddar and Miossec 2013); minimum-jerk motion
   * between them (Flash and Hogan 1985).
   *
   * @param context The occurrence's context.
   * @param props The phases, the stances and whether the frame is braced.
   * @returns The base plan.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` or `reach`, as above.
   * @todo Returns a stateful part; its body must prepare an
   *   `IAutoMovieMotionHumanPreparedPart` and return that.
   */
  export function hang(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBase.IHang<string>,
  ): IAutoMovieMotionHumanActionPlan {
    if (props.stances.length === 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "stances",
        value: 0,
        reason: "a hang needs a stance to hang in",
        fix: "give at least one stance with its holds",
      });
    // Each hold's place is staged under its own name, read by the frame owner,
    // so a rung, a rail, a branch (an affordance) or a point offset from one is
    // aimed at like a named contact point; its outward normal is +Y.
    const staged: Map<string, IAutoMovieMotionFrameTarget> = new Map();
    const aimed: Map<string, IAutoMovieMotionHumanPerformanceAim.IResult> =
      new Map();
    let opened: number = 0;
    const stances: IAutoMovieMotionHumanSupport.IStance[] = props.stances.map(
      (
        stance: IAutoMovieMotionHumanBase.IHangStance<string>,
        i: number,
      ): IAutoMovieMotionHumanSupport.IStance => {
        const at: number = props.phases.at(stance.at);
        if (!(at > opened))
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: `stances[${i}].at`,
            value: stance.at,
            feasible: {
              kind: "range",
              minimum: opened,
              maximum: null,
              unit: "s",
              open: "minimum",
            },
            reason: `"${stance.at}" falls at ${at.toFixed(3)} s, not after ${opened.toFixed(3)} s`,
            fix: "order the stances by their instants",
          });
        if (stance.holds.length === 0)
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: `stances[${i}].holds`,
            value: 0,
            reason: "a stance bears on nothing",
            fix: "give each stance at least one hold",
          });
        const seconds: number = at - opened;
        opened = at;
        return {
          contacts: stance.holds.map(
            (
              hold: IAutoMovieMotionHumanBase.IHold,
              j: number,
            ): IAutoMovieMotionHumanSupport.IContact =>
              held(context, hold, `stances[${i}].holds[${j}].target`, staged),
          ),
          seconds,
          event: stance.at,
          ...(stance.free === undefined
            ? {}
            : { free: stance.free.map(holdPart) }),
          ...(stance.prefer === undefined ? {} : { prefer: stance.prefer }),
          ...(stance.turn === undefined ? {} : { turn: stance.turn }),
        };
      },
    );
    // A rigid frame braced by both hands and both feet in every stance is
    // planned in closed form; any other hang by the support law's keys.
    if (props.braced === true) {
      const braced: hangBraced.IStance[] | null = bracedStances(
        context,
        props,
        staged,
      );
      if (braced !== null)
        return frictional(
          context,
          props,
          planHangBraced(context, props.phases.clock, braced),
        );
    }
    // The last stance holds to the phases' end as one more stance on the same
    // holds, so the support law's own clock lasts the phases.
    const rest: number = props.phases.duration - opened;
    const last: IAutoMovieMotionHumanSupport.IStance = stances.at(-1)!;
    return frictional(
      context,
      props,
      planSupport(
        {
          ...context,
          aim: (
            target: IAutoMovieMotionTarget,
            seconds: number,
          ): IAutoMovieMotionHumanPerformanceAim.IResult => {
            if (target.kind !== "prop") return context.aim(target, seconds);
            const place: IAutoMovieMotionFrameTarget | undefined = staged.get(
              target.point,
            );
            if (place === undefined) return context.aim(target, seconds);
            // The support law reads one hold at one second many times while it
            // solves its keys; the frame is read once per hold and second.
            const key: string = `${target.point}@${seconds}`;
            const known:
              | IAutoMovieMotionHumanPerformanceAim.IResult
              | undefined = aimed.get(key);
            if (known !== undefined) return known;
            const frame: IAutoMovieRigidTransform =
              AutoMovieMotionHumanFrame.at(context, {
                target: place,
                seconds: seconds - context.start,
              });
            const result: IAutoMovieMotionHumanPerformanceAim.IResult = {
              point: frame.position,
              normal: AutoMovieEngineQuaternion.rotateVector(
                frame.rotation,
                UP,
              ),
            };
            aimed.set(key, result);
            return result;
          },
          params: {
            stances:
              rest > 0
                ? [
                    ...stances,
                    {
                      contacts: last.contacts.map(
                        (
                          contact: IAutoMovieMotionHumanSupport.IContact,
                        ): IAutoMovieMotionHumanSupport.IContact => ({
                          part: contact.part,
                          target: contact.target,
                          kind: contact.kind,
                        }),
                      ),
                      seconds: rest,
                      event: HELD,
                      ...(last.prefer === undefined
                        ? {}
                        : { prefer: last.prefer }),
                      ...(last.turn === undefined ? {} : { turn: last.turn }),
                    },
                  ]
                : stances,
          },
        },
        undefined,
        props.braced === true,
      ),
    );
  }

  /**
   * Measure a route before the act's phases are laid out: how long the body
   * takes to walk or run it in whole steps from the entry stance, and how many
   * steps it takes.
   *
   * Use it to size the phase a `travel` fills: give that phase the measured
   * `seconds` through `AutoMovieMotionHumanPhases.sequence`, never a guessed
   * length, because the gait decides the time.
   *
   * Inputs: `target`, the arrival frame, read at the action's start;
   * `arrivalFacing` set to `path` uses the gait's own final heading. The target
   * frame's heading sets the arrival when it is absent. `via` names the frames
   * passed on the way; `pace`, a walking or a running pace (`normal` when
   * absent); `facing`, where the chest faces while walking, along the path,
   * toward a frame or at a fixed world heading in degrees (`path` when absent);
   * `manner`, the performer's manner the gait steps in (the gait's own when
   * absent); `gait`, a styled gait's fields over the pace's own gait (walking
   * or running); `station`, a formation place to keep; `cadence`, a beat to
   * step to; `on`, a moving prop walked on; `elbows`, additional shoulder
   * abduction in [0, 30] degrees; `stride` and `armSwing`, scales of the pace's
   * step and arm swing in [0.6, 1.3] and [0, 2]; `stance`, the standing posture
   * the route sets out from instead of the entry, for an act that stands before
   * it walks (a helped person risen from a chair): the body at rest in it, both
   * feet planted on the ground where it puts them.
   *
   * Result: `seconds` from the first step to rest on the arrival frame,
   * `steps`, the heel strikes of both feet with the closing step, and
   * `lastFootfall`, the seconds to the last heel strike. The same route read by
   * `travel` from the action's start plans the same walk, so the two agree; a
   * route measured from a `stance` is the walk the gait law steps from that
   * stance, and `travel` does not take one.
   *
   * Refusals: the gait law's own: `parameter` on `stride`, `armSwing` or
   * `elbows` outside its range, and a destination it cannot reach in whole
   * steps.
   *
   * Variation: the performer's manner through the gait law.
   *
   * Source: the gait laws (`walk`, `run`), which own stepping.
   *
   * @param context The occurrence's context.
   * @param props The route.
   * @returns The route's measure.
   */
  export function route(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBase.IRouteMeasure,
  ): IAutoMovieMotionHumanBase.IRouted {
    const walks: IAutoMovieMotionHumanActionPlan[] = legged(
      context,
      props,
      0,
      (first: number): number => first,
    );
    const last: IAutoMovieMotionHumanActionPlan = walks.at(-1)!;
    const before: number = walks
      .slice(0, -1)
      .reduce(
        (sum: number, walk: IAutoMovieMotionHumanActionPlan): number =>
          sum + walk.duration,
        0,
      );
    const footfall: number | undefined = last.events.find(
      (event: IAutoMovieMotionHumanActionPlan["events"][number]): boolean =>
        event.name === "lastFootfall",
    )?.share;
    return {
      seconds: before + last.duration,
      steps: walks.reduce(
        (sum: number, walk: IAutoMovieMotionHumanActionPlan): number =>
          sum +
          walk.events.filter(
            (
              event: IAutoMovieMotionHumanActionPlan["events"][number],
            ): boolean => HEEL_STRIKE.test(event.name),
          ).length,
        0,
      ),
      lastFootfall: before + (footfall ?? 1) * last.duration,
      ...(walks.length > 1
        ? {
            legs: walks.map(
              (walk: IAutoMovieMotionHumanActionPlan): number => walk.duration,
            ),
          }
        : {}),
    };
  }

  /**
   * Walk or run a route between two instants of the act: standing still at the
   * entry until `from`, stepping from `from`, and at rest on the arrival frame
   * from the route's end to the phases' end.
   *
   * Use it as the base of an act that moves the body across the floor (a carry
   * to a table, a sidestep along cover). Measure the route with `route` first
   * and size the travel's phase from it.
   *
   * Inputs: the route (`target`, `arrivalFacing`, `via`, `pace`, `facing`,
   * `manner`, `gait`, `station`, `cadence`, `on`, `elbows`, `stride`,
   * `armSwing`, as `route` takes them), with the target read at `from`;
   * `phases`, the act's phases, which the base lasts; `from`, the instant the
   * first step starts; `to`, the instant by which the body has arrived; `pass`,
   * a frame stood on at an instant: the walk to it from `from`, a still hold on
   * it until `pass.at`, and the walk on to `target` from `pass.at`, as `route`
   * with `pass` measures the two legs.
   *
   * Result: the entry posture held until `from`, then the gait law's walk or
   * run shifted to start at `from`, its feet's midpoint arriving on the
   * target's floor point, and from the arrival a quiet stand (`stand`) entered
   * on the walk's last state: the feet keep their last plants while the pelvis
   * settles over them and sways. Its events (each heel strike, `lastFootfall`,
   * `arrive`) and contact windows move with the walk; a foot planted from the
   * walk's start stays planted from the act's start, and one planted at the
   * walk's end stays planted to the act's end. The walk's defaults and the
   * walk's and the stand's variations are reported.
   *
   * Refusals: `base` (axis `base`) when the body was not entered standing;
   * `parameter` (axis `from`) when the route takes longer than the window from
   * `from` to `to`, with the latest second `from` may open at as the feasible
   * maximum, or no feasible value when even the act's start is too late (fix:
   * size the travel's phase by `route`); with `pass`, `parameter` on `pass.at`
   * when the first leg takes longer than `from` to `pass.at`, and on `to` when
   * the second takes longer than `pass.at` to `to`; `route`'s refusals; the
   * gait law's own refusals.
   *
   * Variation: the performer's manner through the gait law; the stand's sway
   * after the arrival, as `stand` varies it.
   *
   * Source: the gait laws (`walk`, `run`), which own stepping; the quiet stance
   * after it as `stand` cites it.
   *
   * @param context The occurrence's context.
   * @param props The route, the phases and the window.
   * @returns The base plan.
   * @throws {AutoMovieMotionHumanRefusal} `base` or `parameter`, as above.
   * @todo Returns a stateful part; its body must prepare an
   *   `IAutoMovieMotionHumanPreparedPart` and return that.
   */
  export function travel<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBase.ITravel<Instant>,
  ): IAutoMovieMotionHumanActionPlan {
    expect(context, "standing");
    if (props.pass !== undefined) return passing(context, props, props.pass);
    const from: number = props.phases.at(props.from);
    const to: number = props.phases.at(props.to);
    const walked: IAutoMovieMotionHumanActionPlan = routed(
      context,
      props,
      from,
    );
    const seconds: number = walked.duration;
    if (to - from < seconds - 1e-9)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "from",
        value: props.from,
        feasible:
          to - seconds >= 0
            ? { kind: "range", minimum: 0, maximum: to - seconds, unit: "s" }
            : null,
        reason: `the route takes ${seconds.toFixed(3)} s, but "${String(props.to)}" falls ${(to - from).toFixed(3)} s after "${String(props.from)}"`,
        fix: "open the travel earlier, or size its phase by AutoMovieMotionHumanBase.route",
      });
    const duration: number = props.phases.duration;
    // A walk share as a share of the act: the walk runs from `from`, and a
    // window open at the walk's start or end stays open to the act's.
    function shifted(share: number): number {
      return (from + share * seconds) / duration;
    }
    // From the arrival the body stands quietly on the walk's last plants: the
    // stand law entered on the walk's final state, so the pelvis settles over
    // the feet from where the walk left it.
    const arrival: number = from + seconds;
    const rest: number = duration - arrival;
    const settled: IAutoMovieMotionHumanActionPlan | undefined =
      rest > 0
        ? prepareStand({
            ...context,
            entry: arrived(context, walked.posture(seconds)),
            params: {},
          })(rest)
        : undefined;
    const variations: NonNullable<
      IAutoMovieMotionHumanActionPlan["variations"]
    > = [...(walked.variations ?? []), ...(settled?.variations ?? [])];
    return {
      duration,
      events: walked.events.map(
        (
          event: IAutoMovieMotionHumanActionPlan["events"][number],
        ): IAutoMovieMotionHumanActionPlan["events"][number] => ({
          ...event,
          share: shifted(event.share),
        }),
      ),
      contacts: walked.contacts.map(
        (
          window: IAutoMovieMotionHumanContactWindow,
        ): IAutoMovieMotionHumanContactWindow => ({
          ...window,
          from: window.from <= 0 ? 0 : shifted(window.from),
          to: window.to >= 1 ? 1 : shifted(window.to),
        }),
      ),
      base: walked.base ?? { kind: "standing" },
      ...(walked.defaults === undefined ? {} : { defaults: walked.defaults }),
      ...(variations.length === 0 ? {} : { variations }),
      // A walk that reads other performers (a station kept in a formation)
      // solves them when the performance prepares the plan.
      ...(walked.prepare === undefined
        ? {}
        : { prepare: (): void => walked.prepare!() }),
      posture: (
        at: number,
        channels?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[1],
        resolution?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[2],
        projection?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[3],
        evaluation?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[4],
      ): IAutoMovieMotionHumanPosture =>
        at < from
          ? context.entry.posture
          : settled !== undefined && at > arrival
            ? settled.posture(
                Math.min(at - arrival, rest),
                channels,
                resolution,
                projection,
                evaluation,
              )
            : walked.posture(
                Math.min(seconds, at - from),
                channels,
                resolution,
                projection,
                evaluation,
              ),
    };
  }

  /**
   * A transition onto the floor: the body goes down from standing, kneeling or
   * crouched over the hands through floor postures at the act's instants, and
   * lies or sits in the last one to the act's end.
   *
   * Use it as the base of an act that gets down: lying on the back, face down
   * or on a side, or sitting on the floor with the legs long, crossed or folded
   * to one side. Name the route the way people get down (VanSant 1988, Phys
   * Ther 68:185, codes the components of the reverse rise): to lie on the back
   * sit down onto the floor and roll back (`sit`, `supine`); to lie face down
   * kneel, go onto hands and knees and lower forward (`kneel`, `quadruped`,
   * `prone`); to lie on a side lie on the back, then roll onto it. A body
   * already lying is turned over by `AutoMovieMotionHumanPose.keys` with lying
   * keys, not by this transition.
   *
   * Inputs: `phases`; `from`, the instant the body starts down; `route`, the
   * floor postures in order, each with the instant it is reached at; the last
   * is the position held.
   *
   * Result: the whole posture at every second. Each floor posture is a set of
   * joint angles and a whole-body tilt, passed through in joint space on
   * minimum-jerk progress between the instants. At every second the lowest
   * collider rests on the floor. Entered standing, the feet keep their place
   * while the body goes down to the first posture, each fitted to its own
   * bearing sole socket; the pelvis then stays over the first landing, or its
   * entry place when already low. Rolling onto a side turns about the long axis
   * with the lower heel held. A folded sitting folds its legs over the last
   * stage. The contact windows are the lying or sitting supports from the
   * arrival on, the feet pivoting until the first stage's release, and the
   * leaning hand of a side sitting. The plan's `base` is lying, or seated for a
   * sitting position. No event, no defaults.
   *
   * Refusals: `parameter` (axis `route`) for an empty route or one that ends in
   * a posture on the way (`sit`, `kneel`, `quadruped`); `base` (axis `base`)
   * when the body enters lying, seated or hanging.
   *
   * Variation: none of its own; the phases time the stages.
   *
   * Source: the floor-rise components (VanSant 1988); minimum-jerk motion
   * (Flash and Hogan 1985); the postures' angles are provisional.
   *
   * @param context The occurrence's context.
   * @param props The phases, the start and the route.
   * @returns The base plan.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` or `base`, as above.
   * @todo Returns a stateful part; its body must prepare an
   *   `IAutoMovieMotionHumanPreparedPart` and return that.
   */
  export function lieDown<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBase.ILieDown<Instant>,
  ): IAutoMovieMotionHumanActionPlan {
    return motionHumanLieDown(context, props);
  }

  /**
   * Moves the body between a raised support's edge seat and lying on its face.
   *
   * Use it to lie on a bed, sofa or bench, or to sit up on its edge. Use
   * {@link lieDown} or {@link getUp} for a transition to or from the floor. Name
   * the prop and its edge seat. The receiving `surface` affordance is level,
   * with its length along local +Z and its head end at -Z. It must fit the
   * stature plus 0.05 m and the shoulder span plus both upper arm radii and
   * 0.10 m. The clearances are provisional.
   *
   * `position` defaults to `supine`. With `rise` absent or false, the body
   * leaves the seat at `from`, reaches the side at the first `at` instant and,
   * for `supine`, reaches the back at the second. With `rise` true, the body
   * leaves the named lying position and reaches the seated pose in the reversed
   * order. The named instants are on the act's phases.
   *
   * The returned base lasts as long as the phases and reports seat and lying
   * contact windows. The body follows the receiving face as it moves. The shape
   * uses VanSant's floor-rise components (1988), with provisional joint angles.
   * Skill and seed affect the result through the caller's phases. The base
   * itself makes no draws and emits no events.
   *
   * @param context The occurrence, including its entry posture and supports.
   * @param props The receiving prop, posture route and named phase instants.
   * @returns A lying or seated base plan.
   * @throws {AutoMovieMotionHumanRefusal} `base` on `edge` when lying down
   *   starts away from a seat. Sit on the edge first. `affordance` on `edge` or
   *   `surface` when the matching site is missing or the receiving face is
   *   undefined or tilted. Name a matching seat or dimensioned level face.
   *   `reach` on `length`, `width` or `surface` when the face is too small or
   *   the torso misses it. Use a larger support or move nearer its centre.
   *   `parameter` on `at` when the route has the wrong number of arrivals.
   * @todo Returns a stateful part; its body must prepare an
   *   `IAutoMovieMotionHumanPreparedPart` and return that.
   */
  export function lieOn<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBase.ILieOn<Instant>,
  ): IAutoMovieMotionHumanActionPlan {
    return motionHumanLieOn(context, props);
  }

  /**
   * Rolls forward or backward on the floor and returns to standing.
   *
   * Use it for one full turn over the back, with no flight. The body bends down
   * from both planted feet until `tucked`, turns 360° until `rolled` and stands
   * at `risen`. The named seconds come from the act's phases and must increase
   * in that order after `from`. The direction defaults to forward along the
   * entry heading. Use `lieDown` to stay on the floor.
   *
   * The tuck's joint angles are provisional. In the turn, the floor is read
   * against bone centres and the travel comes from integrating the height of
   * those centres around the roll. The plan reports the two foot windows and
   * the back and seat contacts. The base emits no events. Seed and skill can
   * vary its phases through the caller's clock.
   *
   * Skill and seed change nothing here.
   *
   * @param context The occurrence and the entry on two planted feet.
   * @param props The act's phases, arrival instants and turn direction.
   * @returns A standing base plan when the turn and rise finish.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `risen` for stages
   *   that do not advance. Name four distinct instants in order. `base` on
   *   `base` if either foot is unplanted. Start standing on both feet.
   * @todo Returns a stateful part; its body must prepare an
   *   `IAutoMovieMotionHumanPreparedPart` and return that.
   */
  export function roll<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBase.IRoll<Instant>,
  ): IAutoMovieMotionHumanActionPlan {
    return planHumanRoll(context, props);
  }

  /**
   * Prepares a complete crawl along the performer's entry heading.
   *
   * Start standing, kneeling or crouched. `kind: "knees"` is the default and
   * travels on the hands, knees and tucked toes. `"bear"` holds the knees above
   * the floor and travels on the hands and toes. Both move in diagonal pairs
   * and end kneeling or crouched respectively. `"inchworm"` folds onto the
   * hands, alternates planting the hands out and the feet in, and ends
   * standing. Use {@link crabWalk} to travel chest-up.
   *
   * `count` defaults to three cycles and rounds to the nearest whole number.
   * The rounded count must be at least one. The diagonal cycle is provisionally
   * 1.2 seconds for a 0.93 m hip, scaled by the square root of relative hip
   * height. `manner` changes the tempo, and skill and seed vary the tempo when
   * requested. The crawl pattern determines the footprints and `count` fixes
   * the cycles. Use `balance` to request a correction between named instants.
   *
   * The plan supplies duration, posture and contact windows. It names `down`
   * and numbered liftoff and touchdown events for each limb. An inchworm also
   * names its plank and folded stances and final rise. Return this complete
   * plan from an action law's `plan`.
   *
   * The diagonal gait follows Patrick, Noah and Yang (2009).
   *
   * @param context The occurrence with its entry posture and prepared body.
   * @param props The crawl kind, cycle count, manner and optional balance.
   * @returns The entire crawl plan, including its final base.
   * @throws {AutoMovieMotionHumanRefusal} `base` on `base` for an entry outside
   *   standing, kneeling and crouched. Start on one of those bases. `parameter`
   *   on `count` if it rounds below one. Give at least one cycle. The inchworm
   *   also refuses a stance the body cannot bear on. Use a body that can fit
   *   the placed supports.
   * @todo Returns a stateful part; its body must prepare an
   *   `IAutoMovieMotionHumanPreparedPart` and return that.
   */
  export function crawl(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanCrawl.IParams,
  ): IAutoMovieMotionHumanActionPlan {
    return motionHumanCrawl({ ...context, params: props });
  }

  /**
   * Counts the whole strides of a chest-up crawl before timing its travel.
   *
   * A stride is at most 0.18 times the performer's stature. Divide the XZ
   * length of the displacement, in entry-local metres, by that limit and round
   * up. The result is at least one, including when staying in place. Skill and
   * seed do not affect this count.
   *
   * No refusal; skill and seed change nothing here.
   *
   * @param context The occurrence whose body supplies the stature.
   * @param to The displacement in the performer's entry frame. Y is ignored.
   * @returns The stride count.
   */
  export function crabCycles(
    context: IAutoMovieMotionHumanActionContext,
    to: IAutoMovieVector3,
  ): number {
    return crabWalkClockCycles(
      Math.hypot(to.x, to.z),
      context.body.measure.stature,
    );
  }

  /**
   * Crawls chest-up with opposite hands and feet stepping together.
   *
   * `to` is an XZ displacement in the performer's entry frame, in metres.
   * `lead` defaults to `feet`. Set `backbend` to extend the chest and reverse
   * the head, available when the body can extend far enough. The pelvis height
   * defaults to 0.22 statures and must be at least 0.10 statures and at most
   * 0.60 times the hip height. Use {@link crabCycles} to time the travel phase
   * for the displacement. The named instants must increase.
   *
   * The base writes the posture and four limb goals, and reports the plant
   * windows. It emits no events. Skill and seed can vary its timing through the
   * caller's phases. The diagonal sequence follows Hildebrand (1965) and the
   * travel uses minimum-jerk progress (Flash and Hogan, 1985).
   *
   * @param context The occurrence with its body and entry posture.
   * @param props The travel, posture choices and act's named instants.
   * @returns The composed base from entry through arrival.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `height` outside the
   *   body's limits. Use the reported range. `parameter` on `backbend` when the
   *   spine cannot reach the arch. Leave the backbend off. `parameter` on
   *   `arrived` for overlapping stages. Order the instants.
   * @todo Returns a stateful part; its body must prepare an
   *   `IAutoMovieMotionHumanPreparedPart` and return that.
   */
  export function crabWalk<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBase.ICrabWalk<Instant>,
  ): IAutoMovieMotionHumanActionPlan {
    return planHumanCrabWalk(context, props);
  }

  /**
   * A transition from the floor to standing: the body rises from lying,
   * kneeling or crouched through stances at the act's instants and stands at
   * the act's end.
   *
   * Use it as the base of an act that gets up off the floor. Name the stances
   * the way adults rise (VanSant 1988, Phys Ther 68:185): symmetrically from
   * the back through sitting and a squat (`sit`, `squat`, `stood`), or by a
   * full rotation, rolling over to face the floor, the palms pressed beside the
   * chest, onto the hands and knees and through a half kneel (`prone`,
   * `palmsDown`, `quadruped`, `halfKneel`, `stood`); from the front, the knees
   * or a crouch start further along that rotation. Read whether a lying body
   * lies on its back with `AutoMovieMotionHumanPose.lain`.
   *
   * Inputs: `phases`; `from`, the instant the body starts up; `route`, the
   * stances in order, each with the instant it is reached at, the last `stood`;
   * `lead`, the foot that steps ahead into a half kneel (the right when
   * absent).
   *
   * Result: the whole posture at every second, from the support planner: each
   * stance rests on what its posture bears on (the seat, the heels and both
   * hands while sitting up; the feet in the squat and standing; the front
   * prone; the front and both palms pressing; the hands, knees and toes on the
   * hands and knees; the trailing knee and both feet in the half kneel), its
   * key the whole-body fit nearest its posture with those parts on the floor
   * and the centre of mass over them. A new support is placed before an old one
   * lets go, the body is carried between keys about a support both hold, and
   * its colliders rest on the floor at every instant. A rise from the back that
   * rolls over turns half about the vertical, so the head stays where it lay.
   * The contact windows are the stances' supports. The plan's `base` is
   * standing. No event, no defaults.
   *
   * Refusals: `base` (axis `base`) when the body enters standing, seated,
   * hanging or leaning; `parameter` (axis `route`) for a route that does not
   * end `stood`; and what the support planner refuses.
   *
   * Variation: none of its own; the phases time the stances.
   *
   * Source: the floor-rise components (VanSant 1988); support transfer before
   * release (Bouyarmane and Kheddar's multi-contact planning); the postures'
   * angles are provisional.
   *
   * @param context The occurrence's context.
   * @param props The phases, the start, the route and the leading foot.
   * @returns The base plan.
   * @throws {AutoMovieMotionHumanRefusal} `base` or `parameter`, as above.
   * @todo Returns a stateful part; its body must prepare an
   *   `IAutoMovieMotionHumanPreparedPart` and return that.
   */
  export function getUp<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBase.IGetUp<Instant>,
  ): IAutoMovieMotionHumanActionPlan {
    return motionHumanGetUp(context, props);
  }

  /**
   * Bear the body on any of its parts, each over its own window, through keyed
   * postures.
   *
   * Use it to lean on a wall, vault, mantle, crawl, hold a plank or an exercise.
   * For a body carried by hand and foot holds use `hang`; for walking use
   * `AutoMovieMotionHumanStep.locomote`; for a held load add
   * `AutoMovieMotionHumanCustody.carry`.
   *
   * Every contact stays on its target over its window, and a part that moves
   * between two contacts lifts clear by `lift`. The postures are followed as
   * closely as the contacts allow. With `balance: "static"`, the centre of mass
   * stays over the supports at every key.
   *
   * Cases: a lean on a wall, counter or rail (forearm or back contact, `ends:
   * "leaning"`); a vault, mantle or handspring (hand contacts, `balance:
   * "free"`); a plank, push-up or wall sit (one key per stop); work under a
   * car (back contact); a pommel or beam hold.
   *
   * Result: every channel over the phases; a contact window per support; an event
   * at each key and at each contact's `from` and `to`. It ends on `ends`, or the
   * base the last supports make. It reports no defaults. Skill and seed change
   * nothing.
   *
   * Modeled on towr `d6c6787`, `variables/nodes_variables_phase_based.h`:
   * phase-based contacts. Source: multi-contact stances (Bouyarmane and Kheddar
   * 2010).
   *
   * @param context The occurrence's context.
   * @param props The phases, contacts, postures and balance.
   * @returns The prepared part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `contacts` when a second
   *   has no support, or on `keys[i].at` out of order: order the instants and
   *   overlap the supports; `reach` on `contacts[i].target` beyond the body: bring
   *   it nearer; `base` on `balance` when the mass leaves the supports: widen them
   *   or give `free`.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function support<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBase.ISupport<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    // Calls the support fit, AutoMovieEngineMotionKeyChannels.prepare and AutoMovieEnginePhysicalSupportFit.
    return pendingAuthoringMember(
      "AutoMovieMotionHumanBase.support",
      [context, props],
    );
  }

  /**
   * Go down from standing onto the palms and knees, or on to lying face down.
   *
   * Use it before `crawl`, `tumble` or a prone act. To lie on the back or a side
   * use `lieDown`; to kneel use `kneelDown`.
   *
   * The body folds at the hips and knees, the palms land at `palms`, then the
   * knees, then the chest for `prone`. The heading is kept.
   *
   * Cases: getting down for a crawl (`quadruped`); dropping prone to aim
   * (`prone`).
   *
   * Result: every channel over the phases; plants on the feet, palms, knees and
   * chest as each bears; events `palms` and `down`. It ends `crouched` or `lying`.
   * It reports no defaults. Skill and seed change nothing.
   *
   * Modeled on Cheetah-Software `c71c5a1`, `FSM_State_RecoveryStand.cpp`: keyed
   * whole-body transitions.
   *
   * @param context The occurrence's context.
   * @param props The phases, the instants and the posture reached.
   * @returns The prepared part.
   * @throws {AutoMovieMotionHumanRefusal} `base` on `base` when not entered
   *   standing: stand first; `parameter` on `palms` when the instants do not
   *   increase: order them.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function crawlDown<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBase.ICrawlDown<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    // Calls the crawl kernel over AutoMovieEngineMotionKeyChannels.prepare.
    return pendingAuthoringMember(
      "AutoMovieMotionHumanBase.crawlDown",
      [context, props],
    );
  }

  /**
   * Roll the body along the ground about one of its axes, to rest.
   *
   * Use it for a log roll, turning over in bed, stop-drop-and-roll, a fall down
   * stairs, a landing roll or a spin on the back or head. For a roll that starts
   * and ends standing use `roll`.
   *
   * The body rolls without slipping: a `long` roll travels one girth a turn and a
   * `transverse` one the length of the tucked back. A `vertical` spin stays on
   * `on`. The rate falls to rest at `to`.
   *
   * Cases: a log roll (`long`, 1 turn); turning over in bed (`long`, 0.5);
   * stop, drop and roll (`long`, 2 or more); a stair fall (`transverse` with
   * `slope`); a parkour landing roll (`transverse`, 1); a backspin or headspin
   * (`vertical`, with `on`).
   *
   * Result: every channel over `[from, to]`; a contact window on each part while
   * the ground bears it; events `turn1`, `turn2` and on at each whole turn. It
   * ends `lying`. It reports no defaults. Skill and seed change nothing.
   *
   * Modeled on JoltPhysics `7f019b7`, `Jolt/Physics/Ragdoll/Ragdoll.h`: a posed
   * body rolling on its contacts.
   *
   * @param context The occurrence's context.
   * @param props The phases, axis, turns, window, shape and ground.
   * @returns The prepared part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `turns` when 0: give a
   *   turn; `base` on `base` for a `long` roll not entered lying: lie down first;
   *   `parameter` on `to` when the window does not close after it opens: end it
   *   later.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function tumble<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBase.ITumble<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    // Calls AutoMovieEngineMotionKeyChannels.prepare and AutoMovieEnginePhysicalProp.roll.
    return pendingAuthoringMember(
      "AutoMovieMotionHumanBase.tumble",
      [context, props],
    );
  }

  /**
   * Slide on a body part until friction stops the body.
   *
   * Use it for a baseball slide, a tackle or a fall that carries on. For one
   * sliding foot use `AutoMovieMotionHumanFoot.slide`; for runners or a board use
   * `glide`.
   *
   * The body travels `v² / (2 μ g)` along its velocity and stops after `v / (μ g)`
   * seconds, then rests to `to`. The joints keep the entry posture unless a part
   * over it writes them.
   *
   * Cases: a feet-first base slide (`seat`); a head-first slide (`front`); a
   * slide tackle (a hip).
   *
   * Result: the root and the bearing parts over `[from, to]`; a sliding contact
   * window on `part`; events `slide` and `stopped`. It ends `seated` or `lying`.
   * It reports no defaults. Skill and seed change nothing.
   *
   * Modeled on bullet3 `d3afe76`, `btSequentialImpulseConstraintSolver.h`: Coulomb
   * sliding friction.
   *
   * @param context The occurrence's context.
   * @param props The phases, part, window, velocity and friction.
   * @returns The prepared part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `friction` when not
   *   positive: give a positive one; `parameter` on `to` before the stop, with the
   *   earliest second: end the window later.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function slide<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBase.ISlide<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    // Calls AutoMovieEnginePhysicalProp.slide.
    return pendingAuthoringMember(
      "AutoMovieMotionHumanBase.slide",
      [context, props],
    );
  }

  /**
   * Glide on a moving deck, on worn runners or on their carved edges.
   *
   * Use it for skateboards, surfboards, water skis, roller skates, ice skates and
   * skis. For standing on a vehicle that only carries the body use `ride`.
   *
   * The soles stay on their sites or runners. The body leans by `atan(v² κ / g)`
   * into a turn of curvature κ, and against a tow's pull. A stroke's foot pushes
   * out and back while the other carries the body.
   *
   * Cases: a skateboard, surfboard, snowboard or windsurf ride (`deck`); a
   * water ski or kite (`deck` with `pull`); roller or ice skating (`runner`
   * with `strokes`); a carved ski turn or skating edge (`edge`).
   *
   * Result: every channel over the phases, the arms left to the act; a plant per
   * foot while it bears; events `push1`, `push2` and on at each stroke. It ends
   * `standing`. It reports no defaults. Skill and seed change nothing.
   *
   * Modeled on JoltPhysics `7f019b7`, `Jolt/Physics/Vehicle/MotorcycleController.h`:
   * lean against the turn.
   *
   * @param context The occurrence's context.
   * @param props The phases, what the body glides on and the crouch.
   * @returns The prepared part.
   * @throws {AutoMovieMotionHumanRefusal} `affordance` on `on.feet` for a site the
   *   prop lacks: name its sites; `parameter` on `on.speed` when the lean passes
   *   the edge's grip, with the feasible range: slow down or widen the turn;
   *   `reach` on `on.feet` beyond the stance: bring them nearer.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function glide<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBase.IGlide<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    // Calls AutoMovieEngineMotionTrajectory and AutoMovieEngineMotionRide.
    return pendingAuthoringMember(
      "AutoMovieMotionHumanBase.glide",
      [context, props],
    );
  }

  /**
   * Push off a surface, drift without weight and catch a hold.
   *
   * Use it in a spacecraft or under water at neutral buoyancy. For a flight
   * under gravity use `AutoMovieMotionHumanFlight`.
   *
   * The limbs extend until `push.at`, and the centre of mass then drifts at a
   * constant velocity. At the catch the hands or feet meet their holds and fold
   * until the body stops.
   *
   * Cases: a cabin glide (`push` and `catch`); drifting free (neither);
   * pulling along handrails (one call per rail).
   *
   * Result: every channel over the phases; a contact window per hold; events
   * `pushed`, `caught` and `stopped`. It ends `airborne`, or `hanging` after a
   * catch. It reports no defaults. Skill and seed change nothing.
   *
   * Source: Newton's first law. No open source models a weightless push-off and
   * catch.
   *
   * @param context The occurrence's context.
   * @param props The phases, the push, the catch and the spin.
   * @returns The prepared part.
   * @throws {AutoMovieMotionHumanRefusal} `reach` on `push.holds` or `catch.holds`
   *   beyond the limbs: bring them nearer; `parameter` on `catch.at` when the
   *   drift does not meet the hold then, with the feasible range: move the instant.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function coast<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBase.ICoast<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    // Calls AutoMovieEngineMotionBallistic with zero gravity and the support fit.
    return pendingAuthoringMember(
      "AutoMovieMotionHumanBase.coast",
      [context, props],
    );
  }

  /**
   * Pump a swing from its seat.
   *
   * The trunk leans back and the knees extend on the forward swing, and both
   * reverse on the way back, locked to the swing's own cycle. Use
   * `AutoMovieMotionHumanFlight.leap` to jump off, and `ride` to sit still on it.
   *
   * Result: every channel over the phases; contact windows on the seat and on each
   * gripped site; an event `turn1`, `turn2` and on at each turning point. It ends
   * `seated`. It reports no defaults. Skill and seed change nothing.
   *
   * Modeled on drake `a09e193`, `examples/pendulum/pendulum_plant.h`: a pendulum
   * driven at its own phase. Source: Case and Swanson 1990 (seated pumping).
   *
   * @param context The occurrence's context.
   * @param props The phases, seat, grips, lean and window.
   * @returns The prepared part.
   * @throws {AutoMovieMotionHumanRefusal} `participant` on `seat` when its prop
   *   publishes no `swing` cycle: author the swing first; `reach` on `hands`
   *   beyond the arms: move the sites nearer; `parameter` on `lean` outside 0 to
   *   45 degrees: give one inside.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function pump<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBase.IPump<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    // Calls AutoMovieEngineMotionRide and AutoMovieEngineMotionOscillator.
    return pendingAuthoringMember(
      "AutoMovieMotionHumanBase.pump",
      [context, props],
    );
  }

  /**
   * Swing from a bar, rings or a trapeze, part way or all the way round.
   *
   * Read the period from `measureSwing` before timing the phases. For a swing on a
   * rope that lands on a spot use `AutoMovieMotionHumanFlight.swing`; for hanging
   * still use `hang`; for hand-over-hand travel use `climb`.
   *
   * The body swings as a physical pendulum about its grips. `keys` shape it as it
   * passes, such as a tap under the bar. With `release` the hands let go at `to`,
   * ready for `AutoMovieMotionHumanFlight.rotate`.
   *
   * Cases: a trapeze or ring swing (an angle); a bar giant (`giant`); a
   * fly-away dismount (`release`).
   *
   * Result: every channel over `[from, to]`; a grip window per hand; events
   * `bottom1`, `bottom2` and on, and `release`. It ends `hanging`, or `airborne`
   * after a release. It reports no defaults. Skill and seed change nothing.
   *
   * Modeled on drake `a09e193`, `examples/acrobot/acrobot_plant.h`: an
   * under-actuated body swung about a bar.
   *
   * @param context The occurrence's context.
   * @param props The phases, grips, amplitude, window, release and shapes.
   * @returns The prepared part.
   * @throws {AutoMovieMotionHumanRefusal} `base` on `base` when not hanging: hang
   *   first; `parameter` on `amplitude` outside 0 to 180 degrees: give one inside;
   *   `reach` on `holds` beyond the arms: move the grips nearer.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function swing<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBase.ISwing<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    // Calls AutoMovieEngineMotionProfile.period and the hang fit.
    return pendingAuthoringMember(
      "AutoMovieMotionHumanBase.swing",
      [context, props],
    );
  }

  /**
   * Read a hanging swing's period and the hips' greatest speed for this body.
   *
   * Use it to time the phases `swing` takes. The inputs are `swing`'s own.
   *
   * The result gives seconds and metres per second, or the refusal `swing` would
   * raise. Skill and seed change nothing.
   *
   * Modeled on drake `a09e193`, `examples/pendulum/pendulum_plant.h`. Source: the
   * physical pendulum's period (Landau and Lifshitz, Mechanics, §11).
   *
   * @param context The occurrence's context.
   * @param props The grips and the amplitude.
   * @returns The measure, or why it cannot be taken: `parameter` on `amplitude`
   *   outside its range, or `reach` on `holds` beyond the arms.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function measureSwing(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBase.IMeasureSwing,
  ): IAutoMovieMotionHumanBase.ISwingMeasure {
    // Calls AutoMovieEngineMotionProfile.period.
    return pendingAuthoringMember(
      "AutoMovieMotionHumanBase.measureSwing",
      [context, props],
    );
  }

  /**
   * Climb a ladder, a tree, a rope, or a row of hand holds.
   *
   * Read the seconds from `measureClimb`. For a climbing wall's own stances use
   * `hang`; for stairs use `AutoMovieMotionHumanStep.climb`; to push up onto a
   * ledge use `support`.
   *
   * One limb moves at a time, so three bear on a ladder, tree or rope. A `hands`
   * route hangs by the arms and, with `body: "swing"`, swings between holds. A
   * ladder's `landing` adds the step onto or off it. A hand left out of `hands`
   * keeps its load.
   *
   * Cases: a ladder (`ladder`, negative `rungs` down); a tree (`branches`,
   * `ground` down); monkey bars or a rope traverse (`hands`); a ledge shimmy
   * (`hands`, `still`); a rope, pole or silk (`rope`); a ladder with a load
   * (one hand in `hands`).
   *
   * Result: every channel over `[from, to]`; a contact window per hold; events
   * `move1`, `move2` and on at each limb's landing. It ends `hanging`, or
   * `standing` on a landing or the ground. It reports the `ladder.*` and `rope.*`
   * defaults it reads. Skill scales the pace; a seed changes nothing.
   *
   * Modeled on towr `d6c6787`, `nlp_formulation.h`: limbs moved over phases between
   * holds.
   *
   * @param context The occurrence's context.
   * @param props The phases, route, climbing hands and window.
   * @returns The prepared part.
   * @throws {AutoMovieMotionHumanRefusal} `affordance` on `route` for a ladder,
   *   tree or rope without the sites: name a climbable prop; `reach` on
   *   `route.holds[i]` beyond the limbs: space the holds nearer; `parameter` on
   *   `to` shorter than the climb, with the earliest second: end it later.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function climb<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBase.IClimb<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    // Calls the hang fit and AutoMovieEngineMotionBrachiation.prepare.
    return pendingAuthoringMember(
      "AutoMovieMotionHumanBase.climb",
      [context, props],
    );
  }

  /**
   * Read how many moves a climb takes and its seconds for this body.
   *
   * Use it to time the phases `climb` takes. The inputs are `climb`'s own. Skill
   * scales the seconds; a seed changes nothing.
   *
   * Modeled on towr `d6c6787`, `parameters.h`: phase durations.
   *
   * @param context The occurrence's context.
   * @param props The route and the climbing hands.
   * @returns The measure, or why it cannot be taken: `affordance` on `route`, or
   *   `reach` on `route.holds[i]`.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function measureClimb(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBase.IMeasureClimb,
  ): IAutoMovieMotionHumanBase.IClimbMeasure {
    // Calls the hang fit's stance clock.
    return pendingAuthoringMember(
      "AutoMovieMotionHumanBase.measureClimb",
      [context, props],
    );
  }

  /**
   * Swim a stroke along a path or in place, on the water or under it.
   *
   * Read the seconds from `measureSwim`. Enter the water with
   * `AutoMovieMotionHumanFlight.arc`; to float without a stroke use `coast`
   * without a push or a catch; to wade use `AutoMovieMotionHumanStep.locomote` with water.
   *
   * The hips follow the path at the stroke's speed, the body pitched to the
   * stroke, and each cycle's limbs sweep the water. A path point under the surface
   * is swum submerged, with the stroke's underwater kick.
   *
   * Cases: any stroke of `IAutoMovieMotionHumanSwim.Kind`; treading water
   * (`treadWater`, no path); an underwater swim (a path under the surface).
   *
   * Result: every channel over `[from, to]`; no contact window; events `stroke1`,
   * `stroke2` and on at each cycle. It ends `immersed`. It reports no defaults.
   * Skill scales the speed and the stroke length; a seed changes the rate.
   *
   * Modeled on dm_control `6139572`, `dm_control/suite/swimmer.py`: a body propelled
   * through a fluid. Source: Craig and Pendergast 1979 (stroke rate and length).
   *
   * @param context The occurrence's context.
   * @param props The phases, stroke, path, cycles, water and window.
   * @returns The prepared part.
   * @throws {AutoMovieMotionHumanRefusal} `base` on `water` when no water lies
   *   under the body: give its height; `parameter` on `to` shorter than the swim,
   *   with the earliest second: end it later.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function swim<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBase.ISwim<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    // Calls AutoMovieEngineMotionHydrodynamics and the swim cycle.
    return pendingAuthoringMember(
      "AutoMovieMotionHumanBase.swim",
      [context, props],
    );
  }

  /**
   * Read how many cycles a swim takes and its seconds for this body.
   *
   * Use it to time the phases `swim` takes. The inputs are `swim`'s own. Skill
   * scales the seconds; a seed changes the rate.
   *
   * Modeled on dm_control `6139572`, `dm_control/suite/swimmer.py`.
   *
   * @param context The occurrence's context.
   * @param props The stroke, path, cycles and water.
   * @returns The measure, or why it cannot be taken: `base` on `water` when no
   *   water lies under the body, or `parameter` on `cycles` below 1.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function measureSwim(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanBase.IMeasureSwim,
  ): IAutoMovieMotionHumanBase.ISwimMeasure {
    // Calls AutoMovieEngineMotionHydrodynamics.
    return pendingAuthoringMember(
      "AutoMovieMotionHumanBase.measureSwim",
      [context, props],
    );
  }
}

/*
 * A hang's hold as the support law's contact: its part, its place staged under
 * a name of its own on the entity that owns the site, and how it touches. A
 * hold bears on another entity's site; the performer's own body is no hold.
 */
function held(
  context: IAutoMovieMotionHumanActionContext,
  hold: IAutoMovieMotionHumanBase.IHold,
  axis: string,
  staged: Map<string, IAutoMovieMotionFrameTarget>,
): IAutoMovieMotionHumanSupport.IContact {
  const kind: "grip" | "bear" =
    hold.kind ?? (hold.effector.type === "hand" ? "grip" : "bear");
  const target: IAutoMovieMotionHumanBase.IHoldTarget = hold.target;
  const anchor: HoldAnchor = holdAnchor(target);
  // The floor under a point, or a frame offset from it (an inclined plate),
  // is a fixed world point with its normal, read once.
  if (anchor.type === "surface") {
    const ground: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(
      context,
      { target, seconds: 0 },
    );
    return {
      part: holdPart(hold.effector),
      target: {
        kind: "point",
        frame: "world",
        at: ground.position,
        normal: AutoMovieEngineQuaternion.rotateVector(ground.rotation, UP),
      },
      kind,
      ...(hold.step === true ? { step: true } : {}),
    };
  }
  if (anchor.entity === undefined || anchor.entity === context.subject)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis,
      value: anchor.site,
      reason: "a hang's hold names a site of the performer's own body",
      fix: "name the entity whose rung, rail, branch or rope the hold takes",
    });
  const name: string = stagedName(anchor.site, target);
  staged.set(name, target);
  return {
    part: holdPart(hold.effector),
    target: { kind: "prop", subject: anchor.entity, point: name },
    kind,
    ...(hold.step === true ? { step: true } : {}),
  };
}

/*
 * A braced hang's stances for the closed-form solver: each limb's hold read
 * once at the action's start (a braced frame is fixed), or null when a stance
 * does not hold both hands and both feet.
 */
function bracedStances(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IHang<string>,
  staged: ReadonlyMap<string, IAutoMovieMotionFrameTarget>,
): hangBraced.IStance[] | null {
  const out: hangBraced.IStance[] = [];
  for (const stance of props.stances) {
    const holds: Partial<Record<hangBraced.Limb, hangBraced.IHold>> = {};
    for (const hold of stance.holds) {
      if (hold.effector.type !== "hand" && hold.effector.type !== "foot")
        return null;
      const limb: hangBraced.Limb = `${hold.effector.side}${hold.effector.type === "hand" ? "Hand" : "Foot"}`;
      const anchor: HoldAnchor = holdAnchor(hold.target);
      const name: string | undefined =
        anchor.type === "site"
          ? stagedName(anchor.site, hold.target)
          : undefined;
      const frame: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(
        context,
        {
          target:
            name === undefined
              ? hold.target
              : (staged.get(name) ?? hold.target),
          seconds: 0,
        },
      );
      holds[limb] = {
        point: frame.position,
        normal: AutoMovieEngineQuaternion.rotateVector(frame.rotation, UP),
        along: AutoMovieEngineQuaternion.rotateVector(frame.rotation, {
          x: 1,
          y: 0,
          z: 0,
        }),
        floor: hold.target.type === "surface",
        support:
          anchor.type === "surface"
            ? { kind: "ground" }
            : { kind: "prop", subject: anchor.entity!, point: name! },
      };
    }
    if (
      holds.leftHand === undefined ||
      holds.rightHand === undefined ||
      holds.leftFoot === undefined ||
      holds.rightFoot === undefined
    )
      return null;
    out.push({
      seconds: props.phases.at(stance.at),
      holds: {
        leftHand: holds.leftHand,
        rightHand: holds.rightHand,
        leftFoot: holds.leftFoot,
        rightFoot: holds.rightFoot,
      },
    });
  }
  return out;
}

/*
 * A hold place's staged name: the site id, with an offset's translation for a
 * point offset from it, so one place keeps one name from stance to stance.
 */
function stagedName(
  site: string,
  place: IAutoMovieMotionHumanBase.IHoldTarget,
): string {
  if (place.type !== "offset") return site;
  const at: IAutoMovieVector3 = place.transform.position;
  return `${site}@${at.x},${at.y},${at.z}:${place.axes ?? "of"}`;
}

type HoldAnchor =
  | IAutoMovieMotionFrameTargetSite
  | IAutoMovieMotionFrameTargetSurface;

function holdAnchor(target: IAutoMovieMotionHumanBase.IHoldTarget): HoldAnchor {
  return target.type === "offset" ? target.of : target;
}

/*
 * The support law's part for a hold's effector.
 */
function holdPart(
  effector: IAutoMovieMotionHumanBase.IHoldEffector,
): IAutoMovieMotionHumanSupport.Part {
  return effector.type === "pelvis"
    ? "seat"
    : HOLD_PARTS[effector.type][effector.side];
}

/*
 * Each sided hold effector's support part, by side.
 */
const HOLD_PARTS: Readonly<
  Record<
    Exclude<IAutoMovieMotionHumanBase.IHoldEffector["type"], "pelvis">,
    Readonly<Record<AutoMovieHumanSide, IAutoMovieMotionHumanSupport.Part>>
  >
> = {
  hand: { left: "leftHand", right: "rightHand" },
  foot: { left: "leftFoot", right: "rightFoot" },
  knee: { left: "leftKnee", right: "rightKnee" },
};

/*
 * The event of the stance that holds a hang's last holds to the phases' end.
 */
const HELD: string = "held";

/*
 * A site frame's outward axis.
 */
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/*
 * A hang plan checked against its holds' friction cones: every window of a
 * hold that states a friction, while it bears before any grip takes the body,
 * is read at its middle, and the line from the effector to the hips there must
 * lean off the hold's outward normal by no more than `atan(friction)`.
 * Parameter context: The act's context.
 * Parameter props: The hang.
 * Parameter plan: The planned hang.
 * Returns: The same plan.
 * When a hold leans outside its friction cone.
 */
function frictional(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IHang<string>,
  plan: IAutoMovieMotionHumanActionPlan,
): IAutoMovieMotionHumanActionPlan {
  const rubbing: {
    at: number;
    hold: IAutoMovieMotionHumanBase.IHold;
    axis: string;
  }[] = props.stances.flatMap(
    (stance: IAutoMovieMotionHumanBase.IHangStance<string>, i: number) =>
      stance.holds.flatMap(
        (hold: IAutoMovieMotionHumanBase.IHold, j: number) =>
          hold.friction === undefined
            ? []
            : [
                {
                  at: props.phases.at(stance.at),
                  hold,
                  axis: `stances[${i}].holds[${j}].friction`,
                },
              ],
      ),
  );
  if (rubbing.length === 0) return plan;
  // Once a grip holds the body, the line to the hips is no longer the bearing
  // effector's force.
  const gripped: number = Math.min(
    1,
    ...plan.contacts
      .filter(
        (w: IAutoMovieMotionHumanContactWindow): boolean => w.kind === "grip",
      )
      .map((w: IAutoMovieMotionHumanContactWindow): number => w.from),
  );
  for (const window of plan.contacts) {
    if (window.kind === "grip" || window.from >= gripped) continue;
    const middle: number =
      ((window.from + Math.min(window.to, gripped)) / 2) * plan.duration;
    // The rubbing hold this window bears: its part's, stanced nearest.
    const own: (typeof rubbing)[number] | undefined = rubbing
      .filter(
        (r: (typeof rubbing)[number]): boolean =>
          holdPart(r.hold.effector) === window.part,
      )
      .sort(
        (a: (typeof rubbing)[number], b: (typeof rubbing)[number]): number =>
          Math.abs(a.at - middle) - Math.abs(b.at - middle),
      )[0];
    // A seat bears the pelvis itself: no limb leans off its normal.
    if (own === undefined || own.hold.effector.type === "pelvis") continue;
    const effector: Exclude<
      IAutoMovieMotionHumanBase.IHoldEffector,
      IAutoMovieMotionHumanEffectorPelvis
    > = own.hold.effector;
    const bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = poseBones(
      context.body,
      resolveHumanPosture(context.body, plan.posture(middle)).pose,
    );
    const line: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      bones.get("hips")!.worldPosition,
      bones.get(FRICTION_BONES[effector.type][effector.side])!.worldPosition,
    );
    const frame: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(
      context,
      { target: own.hold.target, seconds: middle },
    );
    const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      frame.rotation,
      UP,
    );
    const along: number = AutoMovieEngineVector3.dot(line, normal);
    const across: number = AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(
        line,
        AutoMovieEngineVector3.scale(normal, along),
      ),
    );
    const lean: number = (Math.atan2(across, along) * 180) / Math.PI;
    if (along <= 0 || across / along > own.hold.friction!)
      throw new AutoMovieMotionHumanRefusal({
        kind: "base",
        axis: own.axis,
        value: own.hold.friction!,
        feasible: {
          kind: "range",
          minimum: across / Math.max(along, Number.MIN_VALUE),
          maximum: null,
          unit: "",
        },
        reason: `the ${window.part} leans ${lean.toFixed(1)} degrees off its hold's normal, outside its friction cone of ${((Math.atan(own.hold.friction!) * 180) / Math.PI).toFixed(1)} degrees`,
        fix: "set the hold nearer under the hips, or bear on a rougher surface",
      });
  }
  return plan;
}

/*
 * The bone each hold effector bears through for its friction cone: the toes'
 * joint of a foot, the shin of a knee, the hand.
 */
const FRICTION_BONES: Readonly<
  Record<
    Exclude<IAutoMovieMotionHumanBase.IHoldEffector["type"], "pelvis">,
    Readonly<Record<AutoMovieHumanSide, AutoMovieHumanoidBone>>
  >
> = {
  foot: { left: "leftToes", right: "rightToes" },
  knee: { left: "leftLowerLeg", right: "rightLowerLeg" },
  hand: { left: "leftHand", right: "rightHand" },
};

/*
 * A posture given in a frame, placed in the world: its root carried by the
 * frame, and its heading composed after the frame's rotation in the
 * posture's own yaw-pitch-roll convention (`humanPostureHeading`). Joints
 * and limb goals are body-relative and pass through unchanged.
 */
function expressed(
  posture: IAutoMovieMotionHumanPosture,
  frame: IAutoMovieRigidTransform,
): IAutoMovieMotionHumanPosture {
  const turned: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    frame.rotation,
    posture.root,
  );
  return {
    ...posture,
    root: {
      x: frame.position.x + turned.x,
      y: frame.position.y + turned.y,
      z: frame.position.z + turned.z,
    },
    ...humanPostureHeadingAngles(
      AutoMovieEngineQuaternion.multiply(
        frame.rotation,
        humanPostureHeading(posture),
      ),
    ),
  };
}

/*
 * The actions that put a body on each base a command can hold, named in a
 * refusal's fix.
 */
const ENTERED_BY: Readonly<
  Record<"standing" | "seated" | "kneeling" | "lying", string>
> = {
  standing: "a stand or a rise",
  seated: "a sit",
  kneeling: "a kneel",
  lying: "a lie down",
};

/*
 * Refuse a base command whose entry is on another base. Under an overlay the
 * carrier decides the base, so the entry's declared base is what the carrier
 * was entered on and is checked the same way.
 */
function expect(
  context: IAutoMovieMotionHumanActionContext,
  kind: keyof typeof ENTERED_BY,
): void {
  const entered: IAutoMovieMotionHumanBase.Kind = context.entry.base.kind;
  if (entered === kind) return;
  throw new AutoMovieMotionHumanRefusal({
    kind: "base",
    axis: "base",
    value: entered,
    feasible: { kind: "alternatives", values: [kind] },
    reason: `the act needs a ${kind} base, but the body was entered ${entered}`,
    fix: `perform ${ENTERED_BY[kind]} before this act, or build the act on AutoMovieMotionHumanBase.entered`,
  });
}

/*
 * The turn that leaves every direction where it is.
 */
const IDENTITY_TURN: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/*
 * The world frame a carried base rides at a film second: the site, the
 * midpoint frame of two foot sites, or either averaged over one period of the
 * carrier's cycle centred on the second. The average is a fixed eight-point
 * midpoint rule over the period, positions arithmetically and rotations by
 * the normalised sum on one hemisphere, so it is a pure function of the
 * second.
 */
function rideFrame(
  context: IAutoMovieMotionHumanActionContext,
  scope: IAutoMovieMotionEntityReader.IScope,
  props: IAutoMovieMotionHumanBase.IRide<string>,
): (film: number) => IAutoMovieRigidTransform {
  function raw(film: number): IAutoMovieRigidTransform {
    if (props.feet === undefined)
      return AutoMovieEngineMotionFrame.transform(scope, props.site, film);
    return mean([
      AutoMovieEngineMotionFrame.transform(scope, props.feet.left, film),
      AutoMovieEngineMotionFrame.transform(scope, props.feet.right, film),
    ]);
  }
  if (props.average !== true) return raw;
  const entity: string = props.site.entity ?? context.subject;
  const cycle: IAutoMovieMotionCycle | undefined = context
    .entity?.(entity)
    ?.cycle("stride");
  if (cycle === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "average",
      value: "stride",
      reason: `${entity} publishes no stride cycle to average over`,
      fix: "name a cycle the carrier's plan publishes, or ride the site as it moves",
    });
  const SAMPLES: number = 8;
  return (film: number): IAutoMovieRigidTransform => {
    const period: number = cycle.period(film);
    // A carrier at rest has an infinite period: nothing to average over.
    if (period === Infinity) return raw(film);
    const frames: IAutoMovieRigidTransform[] = [];
    for (let i: number = 0; i < SAMPLES; i++)
      frames.push(raw(film + period * ((i + 0.5) / SAMPLES - 0.5)));
    return mean(frames);
  };
}

/*
 * The mean of rigid frames: positions averaged, rotations summed on the first
 * one's hemisphere and normalised (adequate for frames within a quarter turn
 * of each other, as a stride's sway is).
 */
function mean(
  frames: readonly IAutoMovieRigidTransform[],
): IAutoMovieRigidTransform {
  const first: IAutoMovieQuaternion = frames[0]!.rotation;
  let x: number = 0;
  let y: number = 0;
  let z: number = 0;
  let w: number = 0;
  let position: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  for (const frame of frames) {
    position = AutoMovieEngineVector3.add(position, frame.position);
    const q: IAutoMovieQuaternion = frame.rotation;
    const sign: number =
      q.x * first.x + q.y * first.y + q.z * first.z + q.w * first.w < 0
        ? -1
        : 1;
    x += sign * q.x;
    y += sign * q.y;
    z += sign * q.z;
    w += sign * q.w;
  }
  return {
    position: AutoMovieEngineVector3.scale(position, 1 / frames.length),
    rotation: AutoMovieEngineQuaternion.normalize({ x, y, z, w }),
  };
}

/*
 * The tilt part of a turn: the shortest rotation carrying the world's up to
 * where the turn takes it, its heading left out.
 */
function upTilt(turn: IAutoMovieQuaternion): IAutoMovieQuaternion {
  const up: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(turn, {
    x: 0,
    y: 1,
    z: 0,
  });
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
    { x: 0, y: 1, z: 0 },
    up,
  );
  const sine: number = AutoMovieEngineVector3.length(axis);
  if (sine === 0) return IDENTITY_TURN;
  return AutoMovieEngineQuaternion.fromAxisAngle(
    axis,
    (Math.atan2(sine, up.y) * 180) / Math.PI,
  );
}

/*
 * A carried base's contact windows over the whole act: the seat, the seat and
 * both thighs, both feet on the site or each on its own, or none.
 */
function rideContacts(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IRide<string>,
): IAutoMovieMotionHumanContactWindow[] {
  function on(
    site: IAutoMovieMotionFrameTargetSite,
  ): IAutoMovieMotionHumanContactWindow.ISupport {
    return {
      kind: "prop",
      subject: site.entity ?? context.subject,
      point: site.site,
      carries: false,
    };
  }
  function window(
    part: IAutoMovieMotionHumanContactWindow["part"],
    kind: IAutoMovieMotionHumanContactWindow["kind"],
    site: IAutoMovieMotionFrameTargetSite,
  ): IAutoMovieMotionHumanContactWindow {
    return { part, kind, from: 0, to: 1, support: on(site) };
  }
  switch (props.posture) {
    case "seat":
      return [window("seat", "seat", props.site)];
    case "astride":
      return [
        window("seat", "seat", props.site),
        window("leftUpperLeg", "bear", props.site),
        window("rightUpperLeg", "bear", props.site),
      ];
    case "stand":
      return [
        window("leftFoot", "plant", props.feet?.left ?? props.site),
        window("rightFoot", "plant", props.feet?.right ?? props.site),
      ];
    case "hang":
      return [];
  }
}

/*
 * A route's walk or run as the gait law plans it from the entry, or from the
 * stance a measured route states, its target read at `seconds` since the
 * action's start. A law measures the route (`route`) and then travels it
 * (`travel`), so the plan is kept per occurrence and route and planned once.
 */
function routed(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IRoute &
    Pick<IAutoMovieMotionHumanBase.IRouteMeasure, "stance">,
  seconds: number,
): IAutoMovieMotionHumanActionPlan {
  function read(target: IAutoMovieMotionFrameTarget): IAutoMovieRigidTransform {
    return AutoMovieMotionHumanFrame.at(context, { target, seconds });
  }
  const arrival: IAutoMovieRigidTransform = read(props.target);
  const ahead: IAutoMovieVector3 | undefined =
    props.arrivalFacing === "path"
      ? undefined
      : AutoMovieEngineQuaternion.rotateVector(arrival.rotation, {
          x: 0,
          y: 0,
          z: 1,
        });
  const via: IAutoMovieVector3[] | undefined = props.via?.map(
    (target: IAutoMovieMotionFrameTarget): IAutoMovieVector3 =>
      read(target).position,
  );
  const facing: IAutoMovieMotionHumanWalkParams["facing"] =
    props.facing === undefined || props.facing === "path"
      ? undefined
      : props.facing.type === "yaw"
        ? props.facing
        : { type: "toward", toward: read(props.facing).position };
  const key: string = JSON.stringify([
    arrival.position,
    ahead,
    via,
    facing,
    props.pace,
    props.manner,
    props.gait,
    props.station,
    props.cadence,
    props.on,
    props.elbows,
    props.stride,
    props.armSwing,
    props.stance,
  ]);
  const known: Map<string, IAutoMovieMotionHumanActionPlan> =
    ROUTED.get(context) ?? new Map();
  ROUTED.set(context, known);
  const cached: IAutoMovieMotionHumanActionPlan | undefined = known.get(key);
  if (cached !== undefined) return cached;
  const common: Omit<IAutoMovieMotionHumanWalkParams, "pace" | "facing"> = {
    to: arrival.position,
    ...(ahead === undefined
      ? {}
      : { face: (Math.atan2(ahead.x, ahead.z) * 180) / Math.PI }),
    ...(via === undefined ? {} : { via }),
    ...(props.manner === undefined ? {} : { manner: props.manner }),
    ...(props.station === undefined ? {} : { station: props.station }),
    ...(props.cadence === undefined ? {} : { cadence: props.cadence }),
    ...(props.on === undefined ? {} : { on: props.on }),
    ...(props.elbows === undefined ? {} : { elbows: props.elbows }),
    ...(props.stride === undefined ? {} : { stride: props.stride }),
    ...(props.armSwing === undefined ? {} : { armSwing: props.armSwing }),
  };
  const pace: IAutoMovieMotionHumanBase.IRoute["pace"] = props.pace;
  // A walking pace walks in its own gait and a running pace runs in its own,
  // a styled gait's fields laid over either.
  const params: Omit<IAutoMovieMotionHumanWalkParams, "pace"> = {
    ...common,
    ...(facing === undefined || (pace !== undefined && running(pace))
      ? {}
      : { facing }),
  };
  const gait: IAutoMovieMotionHumanWalkGait =
    pace !== undefined && running(pace)
      ? runLaw.GAITS[pace]
      : walkWalking(walkLaw.FROUDE[pace ?? "normal"]);
  const plan: IAutoMovieMotionHumanActionPlan = AutoMovieMotionHumanStep.gait(
    {
      ...context,
      ...(props.stance === undefined
        ? {}
        : { entry: stood(context, props.stance) }),
      params,
    },
    {
      gait: { ...gait, ...props.gait },
      ...(props.on === undefined ? {} : { on: props.on }),
    },
  );
  known.set(key, plan);
  return plan;
}

/*
 * The entry a measured route sets out from when it states a stance: the body
 * standing at rest in that posture, its solved pose, each foot planted on the
 * ground where the posture puts it, and nothing moving.
 */
function stood(
  context: IAutoMovieMotionHumanActionContext,
  posture: IAutoMovieMotionHumanPosture,
): IAutoMovieMotionHumanActionContext["entry"] {
  const entry: IAutoMovieMotionHumanActionContext["entry"] = context.entry;
  const pose: IAutoMovieMotionHumanActionContext["entry"]["pose"] =
    resolveHumanPosture(context.body, posture).pose;
  const bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = poseBones(
    context.body,
    pose,
    undefined,
    FEET,
  );
  const still: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  function foot(
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanActionContext["entry"]["feet"][AutoMovieHumanSide] {
    const bone: IAutoMovieResolvedBone = bones.get(`${side}Foot`)!;
    return {
      ...entry.feet[side],
      ankle: bone.worldPosition,
      rotation: bone.worldRotation,
      planted: true,
      velocity: still,
      acceleration: still,
      spin: still,
    };
  }
  return {
    ...entry,
    posture,
    pose,
    velocity: { ...entry.velocity, linear: still },
    feet: { left: foot("left"), right: foot("right") },
    supports: (["left", "right"] as const).map(
      (
        side: AutoMovieHumanSide,
      ): IAutoMovieMotionHumanActionContext["entry"]["supports"][number] => ({
        part: `${side}Foot`,
        kind: "plant",
        support: { kind: "ground" },
      }),
    ),
    base: { kind: "standing" },
  };
}

/*
 * A route's walks as the gait law plans them: one to the target, or, for a
 * route that passes a frame, one to that frame (passing the `via` frames) and
 * one on to the target stepped from the stance the first arrived in. The first
 * reads its targets at `seconds`, the second at `seconds` plus `on` of the
 * first's length.
 */
function legged(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IRouteMeasure,
  seconds: number,
  on: (first: number) => number,
): IAutoMovieMotionHumanActionPlan[] {
  if (props.pass === undefined) return [routed(context, props, seconds)];
  const first: IAutoMovieMotionHumanActionPlan = routed(
    context,
    { ...props, target: props.pass },
    seconds,
  );
  const onward: IAutoMovieMotionHumanBase.IRouteMeasure = {
    ...props,
    stance: first.posture(first.duration),
  };
  delete onward.via;
  delete onward.pass;
  return [first, routed(context, onward, seconds + on(first.duration))];
}

/*
 * A travel that stands on a frame at an instant (`ITravel.pass`): the entry
 * held until `from`, the first leg's walk, its arrival held still until
 * `pass.at`, the second leg's walk from there, and a quiet stand from its
 * arrival. Each leg's events and contact windows move with it; a numbered
 * event of the second leg continues the first's count, and the first leg's
 * unnumbered events the second repeats (`lastFootfall`, `arrive`) are the
 * second's alone. A foot planted at the first leg's end stays planted to
 * `pass.at`, and one planted at the second's start from it.
 */
function passing<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.ITravel<Instant>,
  pass: IAutoMovieMotionHumanBase.IPass<Instant>,
): IAutoMovieMotionHumanActionPlan {
  const from: number = props.phases.at(props.from);
  const at: number = props.phases.at(pass.at);
  const to: number = props.phases.at(props.to);
  const walks: IAutoMovieMotionHumanActionPlan[] = legged(
    context,
    { ...props, pass: pass.target },
    from,
    (): number => at - from,
  );
  const first: IAutoMovieMotionHumanActionPlan = walks[0]!;
  const second: IAutoMovieMotionHumanActionPlan = walks[1]!;
  const one: number = first.duration;
  const two: number = second.duration;
  if (at - from < one - 1e-9)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "pass.at",
      value: pass.at,
      feasible: null,
      reason: `the walk to the passed frame takes ${one.toFixed(3)} s, but "${String(pass.at)}" falls ${(at - from).toFixed(3)} s after "${String(props.from)}"`,
      fix: "pass the frame later, or size its phase by AutoMovieMotionHumanBase.route with pass (its first leg)",
    });
  if (to - at < two - 1e-9)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "to",
      value: props.to,
      feasible: null,
      reason: `the walk on from the passed frame takes ${two.toFixed(3)} s, but "${String(props.to)}" falls ${(to - at).toFixed(3)} s after "${String(pass.at)}"`,
      fix: "arrive later, or size its phase by AutoMovieMotionHumanBase.route with pass (its second leg)",
    });
  const duration: number = props.phases.duration;
  const arrival: number = at + two;
  const rest: number = duration - arrival;
  const held: IAutoMovieMotionHumanPosture = first.posture(one);
  const settled: IAutoMovieMotionHumanActionPlan | undefined =
    rest > 0
      ? prepareStand({
          ...context,
          entry: arrived(context, second.posture(two)),
          params: {},
        })(rest)
      : undefined;
  // A leg's share as a share of the act.
  function leg(opening: number, length: number): (share: number) => number {
    return (share: number): number => (opening + share * length) / duration;
  }
  const early: (share: number) => number = leg(from, one);
  const late: (share: number) => number = leg(at, two);
  const NUMBERED: RegExp = /^(.*?)(\d+)$/;
  const counts: Map<string, number> = new Map();
  for (const event of first.events) {
    const numbered: RegExpExecArray | null = NUMBERED.exec(event.name);
    if (numbered !== null)
      counts.set(
        numbered[1]!,
        Math.max(counts.get(numbered[1]!) ?? 0, Number(numbered[2])),
      );
  }
  const repeated: Set<string> = new Set(
    second.events
      .map(
        (event: IAutoMovieMotionHumanActionPlan["events"][number]) =>
          event.name,
      )
      .filter((name: string): boolean => !NUMBERED.test(name)),
  );
  const variations: NonNullable<IAutoMovieMotionHumanActionPlan["variations"]> =
    [
      ...(first.variations ?? []),
      ...(second.variations ?? []),
      ...(settled?.variations ?? []),
    ];
  const defaults: NonNullable<IAutoMovieMotionHumanActionPlan["defaults"]> = [
    ...(first.defaults ?? []),
    ...(second.defaults ?? []),
  ];
  return {
    duration,
    events: [
      ...first.events
        .filter(
          (event: IAutoMovieMotionHumanActionPlan["events"][number]): boolean =>
            !repeated.has(event.name),
        )
        .map(
          (
            event: IAutoMovieMotionHumanActionPlan["events"][number],
          ): IAutoMovieMotionHumanActionPlan["events"][number] => ({
            ...event,
            share: early(event.share),
          }),
        ),
      ...second.events.map(
        (
          event: IAutoMovieMotionHumanActionPlan["events"][number],
        ): IAutoMovieMotionHumanActionPlan["events"][number] => {
          const numbered: RegExpExecArray | null = NUMBERED.exec(event.name);
          return {
            ...event,
            name:
              numbered === null
                ? event.name
                : `${numbered[1]}${Number(numbered[2]) + (counts.get(numbered[1]!) ?? 0)}`,
            share: late(event.share),
          };
        },
      ),
    ],
    contacts: [
      ...first.contacts.map(
        (
          window: IAutoMovieMotionHumanContactWindow,
        ): IAutoMovieMotionHumanContactWindow => ({
          ...window,
          from: window.from <= 0 ? 0 : early(window.from),
          to: window.to >= 1 ? at / duration : early(window.to),
        }),
      ),
      ...second.contacts.map(
        (
          window: IAutoMovieMotionHumanContactWindow,
        ): IAutoMovieMotionHumanContactWindow => ({
          ...window,
          from: window.from <= 0 ? at / duration : late(window.from),
          to: window.to >= 1 ? 1 : late(window.to),
        }),
      ),
    ],
    base: second.base ?? { kind: "standing" },
    ...(defaults.length === 0 ? {} : { defaults }),
    ...(variations.length === 0 ? {} : { variations }),
    ...(first.prepare === undefined && second.prepare === undefined
      ? {}
      : {
          prepare: (): void => {
            first.prepare?.();
            second.prepare?.();
          },
        }),
    posture: (
      seconds: number,
      channels?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[1],
      resolution?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[2],
      projection?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[3],
      evaluation?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[4],
    ): IAutoMovieMotionHumanPosture =>
      seconds < from
        ? context.entry.posture
        : seconds < from + one
          ? first.posture(
              seconds - from,
              channels,
              resolution,
              projection,
              evaluation,
            )
          : seconds < at
            ? held
            : settled !== undefined && seconds > arrival
              ? settled.posture(
                  Math.min(seconds - arrival, rest),
                  channels,
                  resolution,
                  projection,
                  evaluation,
                )
              : second.posture(
                  Math.min(two, seconds - at),
                  channels,
                  resolution,
                  projection,
                  evaluation,
                ),
  };
}

/*
 * The feet a stated stance plants.
 */
const FEET: ReadonlySet<AutoMovieHumanoidBone> = new Set<AutoMovieHumanoidBone>(
  ["leftFoot", "rightFoot"],
);

/*
 * The entry a travel's walk leaves at its arrival, for the stand that follows
 * it: the walk's last posture and its solved pose, each foot planted where
 * the walk put it down, and nothing moving, since a walk ends at rest.
 */
function arrived(
  context: IAutoMovieMotionHumanActionContext,
  posture: IAutoMovieMotionHumanPosture,
): IAutoMovieMotionHumanActionContext["entry"] {
  const entry: IAutoMovieMotionHumanActionContext["entry"] = context.entry;
  const still: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  function foot(
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanActionContext["entry"]["feet"][AutoMovieHumanSide] {
    const leg: IAutoMovieMotionHumanPosture["limbs"]["leftLeg"] =
      posture.limbs[`${side}Leg`];
    return {
      ...entry.feet[side],
      ankle: leg?.point ?? entry.feet[side].ankle,
      rotation: leg?.rotation ?? entry.feet[side].rotation,
      planted: true,
      velocity: still,
      acceleration: still,
      spin: still,
    };
  }
  return {
    ...entry,
    posture,
    pose: resolveHumanPosture(context.body, posture).pose,
    velocity: { ...entry.velocity, linear: still },
    feet: { left: foot("left"), right: foot("right") },
  };
}

/*
 * The routes each occurrence planned, by route.
 */
const ROUTED: WeakMap<
  IAutoMovieMotionHumanActionContext,
  Map<string, IAutoMovieMotionHumanActionPlan>
> = new WeakMap();

/*
 * Whether a route's pace runs; any other pace walks.
 */
function running(
  pace: NonNullable<IAutoMovieMotionHumanBase.IRoute["pace"]>,
): pace is IAutoMovieMotionHumanGait.RunPace {
  return pace === "jog" || pace === "run" || pace === "sprint";
}

/*
 * A heel strike's event name (`<side>HeelStrike<n>`).
 */
const HEEL_STRIKE: RegExp = /HeelStrike\d+$/;
