import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMath,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
  type AutoMovieEngineMotionKeyCurve,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidSocket,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionEvent,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanBend,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanEffectorFoot,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanLimits,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlaceOverHead,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanReachGoalStage,
  IAutoMovieMotionHumanStep,
  IAutoMovieMotionHumanTrunk,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionPropLaunch,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieSuperposeMinimumJerk,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_ARM_PLANNED_PEAK } from "../compose/internal/HUMAN_ARM_PLANNED_PEAK";
import type { HumanReachTrajectoryRead } from "../compose/internal/HumanReachTrajectoryRead";
import type { IHumanReachTrajectoryGoal } from "../internal/reach-placement/IHumanReachTrajectoryGoal";
import type { IHumanReachTrajectoryHold } from "../internal/reach-placement/IHumanReachTrajectoryHold";
import type { IHumanTraceTimed } from "../compose/internal/IHumanTraceTimed";
import { humanReachEntityOf } from "../internal/reach-placement/humanReachEntityOf";
import { humanReachTrajectoryLive } from "../internal/reach-placement/humanReachTrajectoryLive";
import { humanReachTrajectoryOwn } from "../internal/reach-placement/humanReachTrajectoryOwn";
import { humanReachTrajectoryPartner } from "../internal/reach-placement/humanReachTrajectoryPartner";
import { humanReachTrajectoryTracked } from "../internal/reach-placement/humanReachTrajectoryTracked";
import { humanReachVariationScatter } from "../compose/internal/humanReachVariationScatter";
import { humanStrokeArm } from "../compose/internal/humanStrokeArm";
import { humanTraceExtremes } from "../compose/internal/humanTraceExtremes";
import { humanTracePlace } from "../compose/internal/humanTracePlace";
import { humanTraceSurfaces } from "../compose/internal/humanTraceSurfaces";
import { prepareCheckHumanReach } from "../compose/internal/prepareCheckHumanReach";
import { prepareHumanArmAnglesAngles } from "../compose/internal/prepareHumanArmAnglesAngles";
import { prepareHumanBendTrunk } from "../compose/internal/prepareHumanBendTrunk";
import { prepareHumanReachAnkleCross } from "../internal/reach-placement/prepareHumanReachAnkleCross";
import { prepareHumanReachLegShift } from "../compose/internal/prepareHumanReachLegShift";
import {
  prepareHumanReachObservation,
} from "../internal/reach-placement/prepareHumanReachObservation";
import {
  prepareHumanReachTrajectory,
} from "../internal/reach-placement/prepareHumanReachTrajectory";
import { prepareHumanReachTrajectoryArm } from "../internal/reach-placement/prepareHumanReachTrajectoryArm";
import { prepareHumanReachTrajectoryBlend } from "../internal/reach-placement/prepareHumanReachTrajectoryBlend";
import { prepareHumanReachTrajectoryLeg } from "../internal/reach-placement/prepareHumanReachTrajectoryLeg";
import { prepareHumanReachVariationAimed } from "../compose/internal/prepareHumanReachVariationAimed";
import { prepareHumanTraceContacts } from "../compose/internal/prepareHumanTraceContacts";
import { prepareHumanTraceTimed } from "../compose/internal/prepareHumanTraceTimed";
import { prepareHumanTrunkPoseTip } from "../compose/internal/prepareHumanTrunkPoseTip";
import { prepareHumanTrunkReachLower } from "../compose/internal/prepareHumanTrunkReachLower";
import { trajectoryArmGoal } from "../compose/internal/trajectoryArmGoal";
import type { IHumanLimbKey } from "../compose/prepared/IHumanLimbKey";
import type { IHumanLimbTrackKeys } from "../compose/prepared/IHumanLimbTrackKeys";
import type { IHumanPlan } from "../compose/prepared/IHumanPlan";
import { joinHumanParts } from "../internal/part-composition/joinHumanParts";
import { planHumanAction } from "../compose/prepared/planHumanAction";
import { polynomialThroughReads } from "../compose/prepared/polynomialThroughReads";
import { prepareHumanAimTrack } from "../compose/prepared/prepareHumanAimTrack";
import { prepareHumanCurve } from "../compose/prepared/prepareHumanCurve";
import { prepareHumanJointTrack } from "../compose/prepared/prepareHumanJointTrack";
import { prepareHumanLimbTrack } from "../compose/prepared/prepareHumanLimbTrack";
import { prepareHumanPart } from "../compose/prepared/prepareHumanPart";
import { prepareHumanPathKeys } from "../compose/prepared/prepareHumanPathKeys";
import { prepareHumanPlan } from "../compose/prepared/prepareHumanPlan";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../posture/internal/HumanHand";
import { HumanHandShape } from "../posture/internal/HumanHandShape";
import { humanOutgoingTrackSecond } from "../perform/internal/humanOutgoingTrackSecond";
import {
  prepareAssembleHumanPosture,
} from "../posture/internal/prepareAssembleHumanPosture";
import { prepareFitHumanFixedWrist } from "../posture/internal/prepareFitHumanFixedWrist";
import { prepareHumanFrameLocal } from "../posture/internal/prepareHumanFrameLocal";
import { preparePoseBones } from "../posture/internal/preparePoseBones";
import { AutoMovieMotionHumanBend } from "./AutoMovieMotionHumanBend";
import { AutoMovieMotionHumanDefaults } from "./AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanFoot } from "./AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanLimits } from "./AutoMovieMotionHumanLimits";
import { AutoMovieMotionHumanStep } from "./AutoMovieMotionHumanStep";
import { AutoMovieMotionHumanTrunk } from "./AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanVariation } from "./AutoMovieMotionHumanVariation";
import type { HumanOverHeadInput } from "./internal/HumanOverHeadInput";
import type { HumanThreadInput } from "./internal/HumanThreadInput";
import type { IHumanLimbBeneath } from "./internal/IHumanLimbBeneath";
import type { IHumanLimbBeneathGoal } from "./internal/IHumanLimbBeneathGoal";
import type { IHumanOverHeadMeasure } from "./internal/IHumanOverHeadMeasure";
import type { IHumanThreadMeasure } from "./internal/IHumanThreadMeasure";
import { measureHumanReachOverHead } from "./internal/measureHumanReachOverHead";
import { measureHumanReachThread } from "./internal/measureHumanReachThread";
import { measureHumanThreadOpening } from "./internal/measureHumanThreadOpening";
import { prepareFixedHumanReachLower } from "./internal/prepareFixedHumanReachLower";
import { prepareHumanBeneath } from "./internal/prepareHumanBeneath";
import { prepareHumanFrame } from "./internal/prepareHumanFrame";
import { prepareHumanKeptReach } from "./internal/prepareHumanKeptReach";
import { prepareHumanLimbBeneath } from "./internal/prepareHumanLimbBeneath";
import { prepareHumanNaturalBend } from "./internal/prepareHumanNaturalBend";
import { prepareHumanOpenPalmReturn } from "./internal/prepareHumanOpenPalmReturn";
import { prepareHumanReachFace } from "./internal/prepareHumanReachFace";
import { prepareHumanReachMeet } from "./internal/prepareHumanReachMeet";
import { prepareHumanReachOverHead } from "./internal/prepareHumanReachOverHead";
import { prepareHumanReachThread } from "./internal/prepareHumanReachThread";
import { prepareHumanReachWrap } from "./internal/prepareHumanReachWrap";
import { prepareHumanStrikeCorrection } from "./internal/prepareHumanStrikeCorrection";
import { prepareLiveHumanFrame } from "./internal/prepareLiveHumanFrame";
import { prepareReadHumanArmBeneath } from "./internal/prepareReadHumanArmBeneath";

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
 * rung tried in order where it can close the gap; a lean joins the trunk's
 * one lean of the arm's goals (`AutoMovieMotionHumanTrunk.within`). A goal on
 * the performer's own segment rides that segment, so it climbs no ladder.
 *
 * Use `arm` or `both` for any hand or arm movement to a place, `leg` for a foot
 * or knee placed off the ground, `strike` for a blow at speed and `prepareMeasure` to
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
 *       reach: AutoMovieMotionHumanReach.prepareMeasure(context, {
 *         limb: "rightArm",
 *         side: "right",
 *         target,
 *       })(0).travel,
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
 *         start: "contact",
 *         end: "release",
 *       },
 *     ],
 *     start: "start",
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
  ): IAutoMovieMotionHumanPreparedPart {
    const left: boolean = props.side === "left";
    const limb: AutoMovieHumanLimb = left ? "leftArm" : "rightArm";
    const spanEnd: number = [props.span, ...(props.transports ?? [])].at(
      -1,
    )!.end;
    const over: IAutoMovieMotionHumanActionContext = {
      ...context,
      beneath: [...(context.beneath ?? []), props.part],
    };
    const read: (t: number) => IAutoMovieMotionHumanPosture =
      prepareHumanBeneath(over);
    const held: (
      posture: IAutoMovieMotionHumanPosture,
      t: number,
    ) => IAutoMovieHumanLimbGoal = prepareReadHumanArmBeneath(over, props.side);
    const end: number = Math.max(
      spanEnd,
      ...props.part.tracks.map(
        (track: IAutoMovieMotionHumanPreparedTrack): number =>
          Number.isFinite(track.end) ? track.end : spanEnd,
      ),
    );
    // The prepared tracks already place the actual arm. Start a later
    // transport on those displayed joints instead of refitting its earlier
    // goals and choosing a different elbow on the seam.
    const base: IAutoMovieMotionHumanActionPlan = {
      end,
      events: [...props.part.events],
      contacts: [],
      posture: read,
    };
    const traced: IHumanPlan = planHumanAction(
      trajectoryArmGoal({
        context,
        base,
        plan: {
          ...base,
          posture: (t: number): IAutoMovieMotionHumanPosture => {
            const posture: IAutoMovieMotionHumanPosture = read(t);
            const goal: IAutoMovieHumanLimbGoal = held(posture, t);
            return {
              ...posture,
              limbs: left ? { leftArm: goal } : { rightArm: goal },
            };
          },
        },
        side: props.side,
        span: props.span,
        ...(props.rest === undefined ? {} : { rest: props.rest }),
        ...(props.transports === undefined
          ? {}
          : { transports: props.transports }),
        ...(props.after === undefined ? {} : { after: props.after }),
      }),
      context,
    );
    const start: number = props.span.start;
    const finish: number = props.after === "angles" ? end : spanEnd;
    // The original limb track closes after posture tracks in playback. Keep
    // it only on the portions the planned trajectory does not write.
    const tracks: readonly IAutoMovieMotionHumanPreparedTrack[] =
      props.part.tracks.flatMap((track: IAutoMovieMotionHumanPreparedTrack): IAutoMovieMotionHumanPreparedTrack[] => {
        if (track.type !== "limb" || track.limb !== limb || track.end <= start || track.start >= finish)
          return [track];
        return [
          ...(track.start < start ? [{ ...track, end: start }] : []),
          ...(track.end > finish ? [{ ...track, start: finish }] : []),
        ];
      });
    return joinHumanParts([
      { ...props.part, tracks },
      prepareHumanPlan(
        { ...traced, events: [], contacts: [], hands: [props.side] },
        {
          name: `trajectory.${limb}`,
          channels: [limb],
          start,
          end: finish,
        },
      ),
    ]);
  }

  /**
   * Bring both hands to a shared site in front of the body.
   *
   * Read the site once at `times.contact`. Use its +Y as up and its +Z as
   * forward. `palms` brings the palms together, `fingertips` meets the
   * index tips, and `clasp` lays the right palm on the left hand's back.
   *
   * The part records contact until `times.release`, or the action end when
   * omitted. An explicit release starts the return to the underlying pose.
   * The arms fit at keys using the body's natural elbow poles. Skill and
   * seed have no effect once the phases and site are given.
   *
   * Uses the shared two-bone limb track, modeled on Unity Animation Rigging's
   * Two Bone IK Constraint. Reports `contact.touch` and `reach.margin`.
   *
   * @param context The occurrence's context.
   * @param props The phases, instants, site and contact.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `reach` (axis `site`) when an arm
   *   cannot place its surface within the contact bound. `parameter` (axis
   *   `times`) for a release at or before contact. `affordance` (axis
   *   `contact`) when a hand already holds a prop.
   */
  export function meet<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanReach.IMeet<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const margin: IAutoMovieMotionHumanDefault.INumbered =
      AutoMovieMotionHumanDefaults.number(context, { key: "reach.margin" });
    return prepareHumanReachMeet(
      context,
      props,
      marginReach(
        { type: "bend", least: margin.value },
        context.body.measure.upperArm,
        context.body.measure.forearm,
      ),
      margin.use,
    );
  }

  /**
   * Bring one hand or its held prop to a region of the face.
   *
   * `touch` uses the index tip, `cover` lays the palm, and `wipe` sweeps
   * the palm across the region once and returns it to the site. The hand
   * arrives at `start` and leaves at `end`. Omit `end` to keep contact
   * through the last active sample. Palm placements use the hand's skin.
   *
   * `drink` brings a vessel's rim to the mouth and tips the head during
   * contact. Take the vessel with a grip prepared to present its rim to the
   * mouth. `phone` places the held prop's `screen` site at an ear. Omitting
   * the prop in either case mimes the movement. Other held tools use the
   * site their grip was acquired to present to the named region.
   *
   * The part emits the arrival under the name given by `start`, and records
   * bare hand contact or continued prop custody. Sampling is deterministic.
   *
   * @param context The occurrence's context.
   * @param props The phases, instants, hand, region, contact and held prop.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `reach` for an incompatible region
   *   or an infeasible arm trajectory. `affordance` for a missing grip, use
   *   or prop site. `parameter` (axis `end`) for reversed contact instants
   *   or a wipe with no time to travel.
   */
  export function face<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanReach.IFace<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return prepareHumanReachFace(context, props);
  }

  /**
   * Pass one hand or foot through a staged garment opening.
   *
   * Use the jacket's matching `leftSleeveOpening` or `rightSleeveOpening`
   * aperture and exit socket. The jacket is already on the collar or held in
   * the opposite hand at the named handle. Seated footwear uses `opening`
   * with the opposite foot planted. Donning keeps the grip that took the
   * footwear. For static entries without a recorded grip, give `held.site`
   * or use the rear `hold` handle by default.
   * Footwear removal selects a heel-counter grip. `off` reverses a sleeve pass.
   * Call once per opening and use `measureThread` to size the phases.
   *
   * The sleeve grip crosses its opening plane at `times.opening`.
   * For footwear, that instant starts insertion or ends withdrawal.
   * For a rigid collar worn on the actor's stationary neck, `off` takes
   * `held.site` with the free `held.hand` at `times.opening`, raises the
   * collar above the crown by `times.clear`, and keeps it in the hand.
   * These instants place the foot and grip path before the arm is fitted.
   * Leave time after `times.clear` for the seated return.
   * For an indexed-cloth sleeve, supply `material` with the preceding holder
   * solve and its `ready` cue, then place `opening` and `clear` explicitly.
   * The arm crosses the moving rim at `opening`, travelling against its
   * winding normal on donning and with it on removal. The opposite hand's
   * material grip already belongs to the preceding holder solve.
   * When seated, use `material.trouser` to guide one foot from the waistband
   * through its cuff. The two openings and the intervening cloth must admit
   * a straight corridor throughout the move. The prior solve keeps the grip.
   * An indexed glove held by another performer uses `material.glove` from
   * `Performance.soft`. From a standing entry with both feet planted, a
   * free hand aligns outside the cuff at `ready`, crosses with its palm at
   * `opening`, and lies inside the palm chamber at `clear`. Supply the
   * individual `stalls` when the five fingertips must enter their own closed
   * passages. Each oriented loop selects its own cloth wall. Keep the
   * wearer's base and the other joint tracks stationary during this fit.
   * An indexed sock held by another performer uses `material.sock` from the
   * earlier `Performance.soft` solve. The stationary seated wearer reaches the
   * cuff toe-first at `opening` and keeps the full foot inside the fabric from
   * `clear`. The seat and opposite foot stay in their entry pose.
   *
   * @param context The occurrence's context.
   * @param props The phases, instants, limb, garment, opening and direction.
   * @returns The limb and grip tracks, custody changes and passage events.
   * @throws {AutoMovieMotionHumanRefusal} For incompatible garment sites,
   *   entry custody or support, unreachable targets, or an unordered clock.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Explains the phases, garment sites and film clock for rigid and material sleeves.
   * @evidence contracts/development/implementation.md#principled-implementation Fits the arm at the passage cues and bounds radial clearance across adjacent material observations.
   * @evidence contracts/development/implementation.md#efficient-algorithms Projects the material at its keys during preparation and interpolates the prepared centre while playing.
   */
  export function thread<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanReach.IThread<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return prepareHumanReachThread(context, props);
  }

  /**
   * Measure the staged exchange's opening, clear and end in action seconds.
   *
   * Use these instants to lay out the phases for `thread` on the same rigid
   * entry. Material passages take authored cues on the preceding solve's clock.
   *
   * @param context The occurrence's context.
   * @param props The limb, garment, opening, direction and optional holder.
   * @returns The recommended instants from the action's start.
   * @throws {AutoMovieMotionHumanRefusal} For infeasible passage geometry.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Explains the rigid inputs and the recommended action-clock instants.
   * @evidence contracts/development/implementation.md#principled-implementation Dispatches the limb to its wardrobe geometry and takes the timing from that pass.
   * @evidence contracts/development/implementation.md#efficient-algorithms Measures the staged geometry without building the final playback tracks.
   */
  export function measureThread(
    context: IAutoMovieMotionHumanActionContext,
    props: HumanThreadInput,
  ): IHumanThreadMeasure {
    return measureHumanReachThread(context, props);
  }

  /**
   * Measure a posed material rim for a threading key.
   *
   * Read the rim at the intended film second with `Performance.softRim`.
   * The result describes that snapshot's projected opening.
   *
   * @param rim World positions in cyclic material order, last joined to first.
   * @returns The centre, winding normal and centred disk clearance.
   * @throws {AutoMovieMotionHumanRefusal} When the rim has no usable planar opening.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Identifies the cyclic material positions and the projected opening result.
   * @evidence contracts/development/implementation.md#principled-implementation Admits a simple planar projection and uses the closest boundary edge to size the centroid's disk.
   * @evidence contracts/development/implementation.md#efficient-algorithms Reads a single posed boundary and spends quadratic time only on the crossing-edge check.
   */
  export function measureThreadOpening(
    rim: readonly IAutoMovieVector3[],
  ): IAutoMovieMotionHumanReach.IThreadOpening {
    return measureHumanThreadOpening(rim);
  }

  /**
   * Reach with an open palm, hold the target, and retrace to the entry hand.
   *
   * @param context The occurrence's context.
   * @param props The hand, palm frame and arrival and departure instants.
   * @returns The arm and finger tracks.
   * @throws {AutoMovieMotionHumanRefusal} For an unordered clock or an unreachable palm frame.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Names the world palm target, arrival and departure, and the returned tracks.
   * @evidence contracts/development/implementation.md#principled-implementation The one arm fits the palm at arrival and retraces its clearance poses on return.
   * @evidence contracts/development/implementation.md#efficient-algorithms Shares the prepared transit poses between the approach and return and reads only the joint curves in playback.
   */
  export function openPalmReturn<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanReach.IOpenPalmReturn<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return prepareHumanOpenPalmReturn(context, props);
  }

  /**
   * Seat a rigid shell or a neck loop, or remove a rigid shell.
   *
   * For donning, enter with the shell held by `hold` or `brace`. The other
   * hand joins by `times.lifted`. The shell descends to `times.placed` and
   * rides the head from `times.release`. A partner holds their pose through release.
   *
   * For removal, enter with both hands free and the shell worn on your own
   * crown. Keep the head and upper body still. Both hands take the side walls
   * at `times.placed`, lift clear at `times.lifted` and keep holding at
   * `times.release` and after the act. Listen for `capture`, `lifted` and `carried`.
   *
   * With `type: "neckLoop"`, enter holding the loop at one of its two handles.
   * The other hand joins at `times.lifted` if free. The loop seats on the
   * stationary partner's nape at `times.placed` and is worn at `times.release`.
   * If only the carrying hand can clear the final descent, the assistant
   * releases at the `assistRelease` event after the loop clears the crown.
   *
   * @param context The occurrence's context.
   * @param props The phases, instants, prop, and shell or loop placement.
   * @returns The overhead course, grips, custody changes and events.
   * @throws {AutoMovieMotionHumanRefusal} For an unordered clock, incompatible
   *   shell, loop or custody, or an obstructed or unreachable path.
   */
  export function overHead<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props:
      | IAutoMovieMotionHumanReach.IOverHead<Instant>
      | IAutoMovieMotionHumanPlaceOverHead.IReach<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return prepareHumanReachOverHead(context, props);
  }

  /**
   * Measure a held shell or neck loop's overhead course in action seconds.
   *
   * For removal, use the measured `placed`, `lifted` and `release` in that
   * order. Lay out the phases for `overHead` on the same entry.
   *
   * @param context The occurrence's context.
   * @param props The shell and its wear site, or the loop and its recipient.
   * @returns The recommended instants from the action's start.
   * @throws {AutoMovieMotionHumanRefusal} For incompatible shell geometry or
   *   an obstructed path.
   */
  export function measureOverHead(
    context: IAutoMovieMotionHumanActionContext,
    props: HumanOverHeadInput,
  ): IHumanOverHeadMeasure {
    return measureHumanReachOverHead(context, props);
  }

  /**
   * Wrap one arm around a stationary partner from behind.
   *
   * Stage the two bodies facing the same way with the actor behind the partner
   * and enough room around the partner's flank. The arm rests its palm on the
   * same side of the chest at `time`. If `end` is earlier than the action's
   * end, the arm withdraws by the same route and returns to the entry pose.
   * Otherwise the palm stays through the final sample.
   *
   * The arm is fitted on the partner's displayed colliders at preparation
   * keys. The part records the unloaded palm contact, the named arrival event
   * and the `clearance.partner` and `reach.margin` defaults it used. Skill and
   * seed change nothing here.
   *
   * @param context The occurrence's context.
   * @param props The phases, instants, arms, partner, side, height and hands.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `participant` (axis `partner`) for an
   *   absent or moving partner. `reach` (axis `partner`) for a trunk the arms
   *   cannot reach around. `parameter` for a front wrap, another height, a
   *   clasp, multiple arms or an unordered window.
   */
  export function wrap<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanReach.IWrap<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const margin: IAutoMovieMotionHumanDefault.INumbered =
      AutoMovieMotionHumanDefaults.number(context, { key: "reach.margin" });
    return prepareHumanReachWrap(
      context,
      props,
      marginReach(
        { type: "bend", least: margin.value },
        context.body.measure.upperArm,
        context.body.measure.forearm,
      ),
      margin.use,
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
   * At `times.point` the wrist lies on the line from the shoulder to the target,
   * as far out as the elbow's `reach.margin` lets it, the hand turned so the
   * index finger runs along that line, and the elbow on its natural pole (Kim,
   * Li, Milutinović and Rosen 2012). The arm leaves its entry place the
   * minimum-jerk time a daily reach takes over the wrist's travel before
   * `times.point` (1.875 times the travel over a 0.55 m/s peak), or at the
   * action's start when that is later, and is back on it by `times.relax`, leaving
   * the line that long before; it holds the line to the action's end when
   * `times.relax` is absent. The hand turns about the wrist toward the target read
   * live at every second, so the index finger's line passes through a moving
   * target, and the fingers take the `point` shape by the same weight.
   *
   * Result: a limb track on the arm, an aim track on the hand and the index
   * finger's first phalanx toward the target, the finger joints of the `point`
   * shape, the target as a live input named `reach.point.<side>`, and the
   * events `point` and `relax` (the latter only with `times.relax`). It reports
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
   *   it first. `parameter` (axis `times`) for a relax not after the point: order
   *   them. A key the arm cannot take refuses with the limb fit's kind, its
   *   axis under `keys[i]`.
   */
  export function point<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanReach.IPoint<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const time: number = props.phases.time(props.times.point);
    const relax: number | undefined =
      props.times.relax === undefined
        ? undefined
        : props.phases.time(props.times.relax);
    if (relax !== undefined && !(relax > time))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "times",
        value: { point: props.times.point, relax: props.times.relax },
        reason: `the arm relaxes at ${relax} s, not after it points at ${time} s`,
        fix: "name a relax instant after the point instant",
      });
    const side: AutoMovieHumanSide = props.side;
    const left: boolean = side === "left";
    const pose: IAutoMoviePose = context.entry.pose;
    const posture: IAutoMovieMotionHumanPosture = context.entry.posture;
    const hand: AutoMovieHumanoidBone = left ? "leftHand" : "rightHand";
    const finger: AutoMovieHumanoidBone = left
      ? "leftIndexProximal"
      : "rightIndexProximal";
    const bones: IAutoMovieResolvedBones = preparePoseBones(context.body)(pose);
    const shoulder: IAutoMovieVector3 =
      bones[
        left
          ? AutoMovieEngineBoneIndex.leftUpperArm
          : AutoMovieEngineBoneIndex.rightUpperArm
      ]!.worldPosition;
    const target: IAutoMovieVector3 = prepareHumanFrame(
      context,
      props.target,
    )().at(time).position;
    const floor: { origin: IAutoMovieVector3; yaw: number } = {
      origin: posture.root,
      yaw: posture.yaw,
    };
    const local: ReturnType<typeof prepareHumanFrameLocal> =
      prepareHumanFrameLocal(floor);
    if (local(target).z < local(shoulder).z)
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
    const margin: IAutoMovieMotionHumanDefault.IValued =
      AutoMovieMotionHumanDefaults.value(context, { key: "reach.margin" });
    const wrist: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      shoulder,
      AutoMovieEngineVector3.scale(
        direction,
        marginReach(
          { type: "bend", least: numeric(margin) },
          context.body.measure.upperArm,
          context.body.measure.forearm,
        ),
      ),
    );
    const bend: IAutoMovieVector3 | null = prepareHumanNaturalBend(
      context,
      side,
    )(wrist);
    if (bend === null)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "target",
        value: target,
        reason: `the target lies on the line from the head through the ${side} shoulder, where the elbow has no natural pole`,
        fix: "turn the body toward the target first",
      });
    const entry: IAutoMovieResolvedBone = bones[AutoMovieEngineBoneIndex[hand]]!;
    const rest: IHumanLimbKey["goal"] = {
      point: entry.worldPosition,
      rotation: entry.worldRotation,
      bend: bones[
        left
          ? AutoMovieEngineBoneIndex.leftLowerArm
          : AutoMovieEngineBoneIndex.rightLowerArm
      ]!.worldPosition,
    };
    const aimed: IHumanLimbKey["goal"] = {
      point: wrist,
      // The hand turned so the index finger's rest line, wrist to knuckle,
      // runs along the line to the target.
      rotation: AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineMath.rotationBetween(
          AutoMovieEngineVector3.subtract(
            bones[AutoMovieEngineBoneIndex[finger]]!.worldPosition,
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
    const rise: number = Math.max(0, time - lead);
    const fall: number | undefined =
      relax === undefined ? undefined : Math.max(time, relax - lead);
    const end: number = relax ?? props.phases.end;
    const keys: IHumanLimbKey[] = [
      ...(rise < time ? [{ time: rise, goal: rest }] : []),
      { time, goal: aimed },
      ...(fall !== undefined && fall > time
        ? [{ time: fall, goal: aimed }]
        : []),
      ...(relax === undefined ? [] : [{ time: relax, goal: rest }]),
    ].map(
      (key: {
        time: number;
        goal: IHumanLimbKey["goal"];
      }): IHumanLimbKey => ({ type: "stop", pose, ...key }),
    );
    // The aim and the finger shape fade in over the rise and out over the
    // fall, each between two stops (a minimum-jerk ramp).
    const weight: AutoMovieEngineMotionKeyCurve.IKey[] = [
      ...(rise < time ? [{ time: rise, value: 0 }] : []),
      { time, value: 1 },
      ...(fall !== undefined && fall > time ? [{ time: fall, value: 1 }] : []),
      ...(relax === undefined ? [] : [{ time: relax, value: 0 }]),
    ].map(
      (key: { time: number; value: number }): AutoMovieEngineMotionKeyCurve.IKey => ({
        type: "stop",
        ...key,
      }),
    );
    const input: string = left ? "reach.point.left" : "reach.point.right";
    const knuckle: IAutoMovieResolvedBone = bones[AutoMovieEngineBoneIndex[finger]]!;
    const tracks: IAutoMovieMotionHumanPreparedTrack[] = [
      prepareHumanLimbTrack({
        start: rise,
        end,
        body: context.body,
        limb: left ? "leftArm" : "rightArm",
        keys,
        command: "AutoMovieMotionHumanReach.point",
        ...(context.work === undefined ? {} : { work: context.work }),
      }),
      ...Object.entries(HumanHandShape(side, "point")).map(
        ([bone, angles]): IAutoMovieMotionHumanPreparedTrack =>
          prepareHumanJointTrack({
            start: rise,
            end,
            weight,
            bone: bone as AutoMovieHumanoidBone,
            angles: [
              {
                type: "stop",
                time,
                value: { x: angles![0], y: angles![1], z: angles![2] },
              },
            ],
            blend: "replace",
          }),
      ),
      // Aim the posed phalanx after the hand shape places its joints.
      prepareHumanAimTrack({
        start: rise,
        end,
        weight,
        input,
        bones: [hand, finger],
        weights: [1, 1],
        // The first phalanx's own line, knuckle to middle joint, in its frame.
        axis: AutoMovieEngineVector3.normalize(
          AutoMovieEngineQuaternion.rotateVector(
            AutoMovieEngineQuaternion.inverse(knuckle.worldRotation),
            AutoMovieEngineVector3.subtract(
              bones[
                left
                  ? AutoMovieEngineBoneIndex.leftIndexIntermediate
                  : AutoMovieEngineBoneIndex.rightIndexIntermediate
              ]!.worldPosition,
              knuckle.worldPosition,
            ),
          ),
        ),
      }),
    ];
    return prepareHumanPart({
      tracks,
      inputs: [{ name: input, target: props.target }],
      events: [
        { name: "point", time },
        ...(relax === undefined
          ? []
          : [{ name: "relax", time: relax }]),
      ],
      defaults: [margin.use],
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
   * @param side The arm.
   * @returns The reader of a pose: the arm's angles, clinical degrees.
   */
  export function prepareAngles(
    side: AutoMovieHumanSide,
  ): (pose: IAutoMoviePose) => IAutoMovieMotionHumanArmAngles.IAngles {
    return prepareHumanArmAnglesAngles(side);
  }

  /**
   * An arm moved through its stages as one trajectory: goals reached and held,
   * strokes repeated, paths traced, then back to rest at `back`, or left at the
   * last stage when `back` is absent (a lift, a take).
   *
   * The arm leaves its entry angles at `start` and arrives at the first goal (or
   * the start of its setback) by the first stage's `start`; a stage without
   * `end` is left as soon as it is reached, the last one too when the arm
   * returns. The returned arm takes its entry place again by `back`. The arm
   * is one limb track from `start` to `back` (the action's end when absent),
   * keyed at rest on its entry place at `start`, at rest on each stage's goal as
   * it is reached and left, and back at `back`, so every segment between two
   * stop keys is the minimum-jerk quintic (Flash and Hogan 1985). Strokes and
   * traces keep their interior paths and rests. Each key is fitted once on
   * the displayed body beneath the reach, including recruited recourse. A goal laid on the performer's own
   * segment is held in that segment's frame, read live as the input
   * `reach.<side>.on`, so the hand rides it. A hand `shape` is the shape's
   * finger joints, weighed in over the reach and held to the end.
   *
   * With `keep`, the subjects are laid on every key's goal, placed where the
   * performance has them at that second: a performer's segments among the
   * bodies it clears, an entity's shapes and the scene's obstacles among what
   * no human body carries. The swept arm keeps the requested clearance over
   * the whole trajectory.
   *
   * A goal a lean serves is offered to the trunk as one lean for the arm's
   * goals (`AutoMovieMotionHumanTrunk.within`), joined into the part; the
   * other rungs of the recourse join their own parts.
   *
   * A `trace` stage carries the effector along its path in the path's frame
   * from `start` to `end`: the path is laid out, timed and sized as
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
   * Compatible live goals on one independently moving rigid prop site keep
   * their keys in that site's frame. The grip follows the current leaf or
   * carrier transform between keys, using the prepared base for its fit when
   * given. A separate world hold after release keeps its own frame.
   *
   * An observed prop touch fits the nominal reach and its recourse from the
   * prop's entry frame. Playback introduces the prop's sampled displacement
   * through the approach, follows it through the hold and fades it on return.
   *
   * Refuses with `reach` (axis `stages[i].goal.target`) when a goal lies beyond
   * what the recourse allows, with `feasible` the reachable distance range from
   * the shoulder, and (axis `stages[i].path.points[k]`) for a traced point
   * beyond the arm's reach on the posture beneath the trace at the smallest or
   * the largest size a pass can be drawn at; with `parameter` (axis `stages`)
   * for an empty list or stages out of clock order, (axis `stages[i].end`)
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
   */
  export function arm<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanReach.IArm<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const { base, part } = prepareArm(context, props);
    return joinHumanParts([...base, part]);
  }

  /** Bind the body recourse and the arm separately for an acquiring caller. */
  export function prepareArm<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanReach.IArm<Instant>,
  ): {
    base: readonly IAutoMovieMotionHumanPreparedPart[];
    part: IAutoMovieMotionHumanPreparedPart;
  } {
    const uses: IAutoMovieMotionHumanDefault.IUse[] = [];
    const variations: IAutoMovieMotionHumanVariation.IUse[] = [];
    const limb: IAutoMovieMotionHumanReach.Limb =
      props.side === "left" ? "leftArm" : "rightArm";
    const entry: IHumanLimbKey["goal"] = goalAtEntry(context, limb, props.side);
    const observation: IReachObservation | undefined = prepareReachObservation(
      context,
      props,
    );
    const movingSite: IAutoMovieMotionFrameTargetSite | undefined =
      observation === undefined && props.keep === undefined
        ? movingReachSite(context, props)
        : undefined;
    const beneath: IAutoMovieMotionHumanPreparedPart | undefined =
      movingSite === undefined && props.keep === undefined
        ? undefined
        : props.beneath;
    const staged: IAutoMovieMotionHumanActionContext =
      beneath === undefined || context.beneath?.includes(beneath) === true
        ? context
        : withParts(context, [beneath]);
    const nominal: IAutoMovieMotionHumanActionContext =
      observation?.nominal ?? staged;
    const trajectory: ITrajectory = stages(
      nominal,
      props,
      props.side,
      "arm",
      props.shape ?? "relaxed",
      entry.point,
      uses,
      variations,
      (goal) =>
        prepareHumanReachTrajectoryArm(nominal, {
          ...goal,
          ...(props.elbow === undefined ? {} : { bend: props.elbow }),
        }),
    );
    const recruits: readonly IAutoMovieMotionHumanPreparedPart[] = recourse(
      nominal,
      props,
      trajectory,
      uses,
    );
    const fitting: IAutoMovieMotionHumanActionContext = withParts(
      nominal,
      recruits,
    );
    const wristAngles: boolean =
      props.keep === undefined &&
      observation === undefined &&
      props.stages.every((stage) =>
        stage.type === "goal"
          ? bareContact(context, stage.goal)
          : stage.type === "stroke" &&
            stage.stroke.type === "between" &&
            bareContact(context, stage.stroke.from) &&
            bareContact(context, stage.stroke.to),
      );
    // The performer's own segment a goal lays the hand on, which it rides.
    const on: AutoMovieHumanoidBone | undefined = props.stages
      .map(
        (
          stage: IAutoMovieMotionHumanReach.IStage<string>,
        ): AutoMovieHumanoidBone | undefined =>
          stage.type === "goal"
            ? humanReachTrajectoryOwn(context, stage.goal.target)
            : undefined,
      )
      .find(
        (bone: AutoMovieHumanoidBone | undefined): boolean =>
          bone !== undefined,
      );
    const fingers: readonly IAutoMovieMotionHumanPreparedTrack[] =
      props.shape === undefined
        ? []
        : shaped(props.side, props.shape, trajectory, props.phases.end);
    const shapedPlan: boolean =
      props.keep?.onPartner !== undefined && fingers.length > 0;
    const keyed: {
      track: IAutoMovieMotionHumanPreparedTrack;
      inputs: readonly IAutoMovieMotionHumanPreparedInput[];
    } = props.keep === undefined
      ? keyedLimb(fitting, {
          limb,
          entry,
          side: props.side,
          trajectory,
          end: props.phases.end,
          command: "AutoMovieMotionHumanReach.arm",
          ...(observation === undefined ? {} : { observation }),
          ...(on === undefined ? {} : { on }),
          ...(movingSite === undefined ? {} : { movingSite }),
          ...(wristAngles ? { wristAngles: true } : {}),
        })
      : {
          inputs: [],
          track: prepareHumanKeptReach(
            shapedPlan
              ? withParts(fitting, [prepareHumanPart({ tracks: fingers })])
              : fitting,
            {
              end: props.phases.end,
              goal: trajectory.read,
              keep: props.keep,
              side: props.side,
              ...(on === undefined ? {} : { on }),
              ...(trajectory.rise === undefined
                ? {}
                : { rise: trajectory.rise }),
              span: {
                start: trajectory.start,
                ready: trajectory.ready,
                relax:
                  trajectory.end === undefined
                    ? props.phases.end
                    : trajectory.relax,
                end: trajectory.end ?? props.phases.end,
                knots: trajectory.keys.map((key): number => key.time),
              },
            },
          ),
        };
    return {
      base: recruits,
      part: prepareHumanPart({
        tracks: shapedPlan ? [keyed.track] : [keyed.track, ...fingers],
        inputs: keyed.inputs,
        events: trajectory.events ?? [],
        contacts: trajectory.contacts ?? [],
        defaults: uses,
        variations,
      }),
    };
  }

  /**
   * Both arms moved through their stages, each as `arm` moves it: an arm
   * whose goal lies on the other arm (a hand on the other elbow) holds that
   * goal in the other arm's segment, read live, so it rides it, and crossed
   * arms each ride the other.
   *
   * Refuses as `arm` does for each arm (axes under `left.` and `right.`), and
   * with `parameter` (axis `left.side` or `right.side`) for an arm named on the
   * wrong side.
   *
   * @param context The occurrence's context.
   * @param props The two arms.
   * @returns The part, both arms' tracks and leans together.
   */
  export function both<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanReach.IBoth<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    for (const { side, named } of [
      { side: "left", named: props.left.side },
      { side: "right", named: props.right.side },
    ] as const)
      if (named !== side)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: `${side}.side`,
          value: named,
          feasible: { kind: "alternatives", values: [side] },
          reason: `the ${side} arm's props name the ${named} arm`,
          fix: `name the ${side} arm under ${side}`,
        });
    return joinHumanParts([
      prefixed("left.", (): IAutoMovieMotionHumanPreparedPart =>
        arm(context, props.left),
      ),
      prefixed("right.", (): IAutoMovieMotionHumanPreparedPart =>
        arm(context, props.right),
      ),
    ]);
  }

  /**
   * The hand less strained by a goal: each hand's elbow placed where it strains
   * least for the goal's wrist (`AutoMovieMotionHumanBend.solve`), and the hand
   * of the lesser strain chosen. Where neither hand reaches, the one with the
   * larger slack (`prepareMeasure`); on an exact tie, the hand on the target's side of
   * the body's heading.
   *
   * Refuses as `arm` does: `parameter` (axis `goal.effector`) for an
   * effector no arm carries, and `affordance` (axis `goal.effector.prop`) for
   * a held prop no hand holds; give an arm effector or hold the prop first.
   * Skill and seed change nothing here.
   *
   * @param context The occurrence's context.
   * @param props The goal, an optional left-hand target, and the second.
   * @returns The side.
   */
  export function side(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanReach.ISide,
  ): AutoMovieHumanSide {
    const time: number = props.time ?? 0;
    const posture: IAutoMovieMotionHumanPosture = context.entry.posture;
    const trunk: IAutoMovieMotionHumanBend.ITrunk = prepareHumanBendTrunk(
      context.body,
    )(posture);
    function goalOf(side: AutoMovieHumanSide): IAutoMovieMotionHumanEffectorGoal {
      const goal: IAutoMovieMotionHumanEffectorGoal = sided(props.goal, side);
      return side === "left" && props.leftTarget !== undefined
        ? { ...goal, target: props.leftTarget }
        : goal;
    }
    function strain(side: AutoMovieHumanSide): number {
      const goal: IAutoMovieHumanLimbGoal = prepareHumanReachTrajectoryArm(
        context,
        {
          side,
          goal: goalOf(side),
          shape: "relaxed",
          opening: time,
          contact: time,
          back: 0,
          uses: [],
          variations: [],
        },
      )(posture, time);
      const moment: Pick<
        IAutoMovieMotionHumanBend.ISolve,
        "posture" | "trunk" | "point" | "rotation"
      > = {
        posture,
        trunk,
        point: goal.point,
        ...(goal.rotation === undefined ? {} : { rotation: goal.rotation }),
      };
      try {
        const fixed = { body: context.body, side };
        return AutoMovieMotionHumanBend.prepareStrain(fixed)(
          moment,
          AutoMovieMotionHumanBend.prepareSolve(fixed)(moment),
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
      const leftSlack: number = prepareMeasure(context, {
        limb: "leftArm",
        side: "left",
        target: props.leftTarget ?? target,
      })(time).slack;
      const rightSlack: number = prepareMeasure(context, {
        limb: "rightArm",
        side: "right",
        target,
      })(time).slack;
      if (leftSlack !== rightSlack)
        return leftSlack > rightSlack ? "left" : "right";
    }
    // The body's left is its heading's +X in the floor frame.
    const point: IAutoMovieVector3 = prepareHumanFrame(
      context,
      props.goal.target,
    )().at(time).position;
    return prepareHumanFrameLocal({ origin: posture.root, yaw: posture.yaw })(
      point,
    ).x >= 0
      ? "left"
      : "right";
  }

  /**
   * A leg moved through its stages (a kick, a step onto a rung, a knee to a
   * pad), planned as `arm` is, the knee bent as `knee` asks.
   *
   * The ankle leaves its place as the body is entered at `start`, reaches each
   * stage's goal at its `start` and leaves it at its `end`, and is back on its
   * entry place by `back`. The leg is one limb track keyed at those instants,
   * each key a stop, so every segment between them is the minimum-jerk quintic
   * (Flash and Hogan 1985); it is fitted once at each key on the body as the
   * action is entered, with no trajectory planner: a leg's trajectory crosses
   * no body of its own the way an arm's does. A stroke or a trace stage is
   * keyed at its window's ends.
   *
   * With `shift`, prepare the least level root displacement at each goal key
   * that keeps the reaching and planted ankles within their hips' reach.
   * The other foot keeps its displayed plant and the trunk keeps its heading.
   *
   * An `ankleCross` course bears on the opposite thigh from a stationary
   * seat, preserves its supporting leg and returns the lifted foot to ground.
   * Its fitted joint keys preserve clearance through the full sweep.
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
    props: IAutoMovieMotionHumanReach.ILeg<Instant> | IAutoMovieMotionHumanReach.ILegAnkleCross<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    if ("type" in props) return prepareHumanReachAnkleCross(context, props);
    const left: boolean = props.side === "left";
    const foot: string = left ? "leftFoot" : "rightFoot";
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
      (left ? context.entry.feet.left : context.entry.feet.right).ankle,
      uses,
      variations,
      (goal) =>
        prepareHumanReachTrajectoryLeg(context, {
          ...goal,
          ...(props.knee === undefined ? {} : { bend: props.knee }),
        }),
    );
    const shift: IAutoMovieMotionHumanPreparedPart | undefined =
      props.shift === true
        ? prepareHumanReachLegShift(
            context,
            props.side,
            trajectory,
            props.phases.end,
          )
        : undefined;
    const based: IAutoMovieMotionHumanActionContext = shift === undefined
      ? context
      : { ...context, beneath: [...(context.beneath ?? []), shift] };
    return prepareHumanPart({
      tracks: [
        ...(shift?.tracks ?? []),
        keyedLimb(based, {
          limb: left ? "leftLeg" : "rightLeg",
          side: props.side,
          trajectory,
          end: props.phases.end,
          command: "AutoMovieMotionHumanReach.leg",
        }).track,
      ],
      events: trajectory.events ?? [],
      contacts: shift === undefined
        ? (trajectory.contacts ?? [])
        : [...shift.contacts, ...(trajectory.contacts ?? [])],
      defaults: uses,
      variations,
    });
  }

  /**
   * A strike: a goal met at a speed along `through` (a boundary velocity at
   * contact, Putnam 1993), followed through past the contact, the contact event
   * at the decisive instant.
   *
   * The limb leaves its entry placement at `start` for a wind-up point behind
   * the contact along `through`, then the effector runs the line through the
   * contact with its speed rising as a minimum-jerk profile from rest to the
   * contact speed, exactly at the contact point at `time`, and falling the same
   * way to rest `follow` metres past it, and the limb is back by `end`. The
   * acceleration takes the shorter of half the time from `start` to `time` and the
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
   * `release` drive, the speed is that prop's launch speed at `time`.
   *
   * The limb is one limb track keyed where these laws place it: at rest on its
   * entry place at `start` and at the path's onset, at rest on the wind-up, on
   * the contact point at `time`, which it passes through, at rest at the
   * follow-through's end and back on its entry place at `end`. Each goal is
   * fitted on the posture beneath at its key. The position curve integrates
   * the declared drive and joins offsets between keys with rest-to-rest
   * minimum-jerk units (Flash and Hogan 1985). The attitude places the effector
   * on the target at contact. The part emits `contact` at `time`.
   *
   * Refuses as `arm` does, with `parameter` (axis `drive.speed`) for a stated
   * speed that is not positive; (axis `follow`) for a follow-through that does
   * not end before `end`, or is not positive with an `impact`; (axis `impact`)
   * for a share outside (0, 1]; (axis `start`) for instants out of order or a
   * run toward the contact that would start before `start`; (axis
   * `corrections`) for a correction starting out of order or before `start`,
   * or ending at any second other than `time`; and with
   * `affordance` (axis `drive`) for a released prop with no launch at `time`.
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
    const start: number = props.phases.time(props.start);
    const time: number = props.phases.time(props.time);
    const end: number = props.phases.time(props.end);
    if (!(start < time && time < end))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "start",
        value: `${props.start} ${props.time} ${props.end}`,
        reason: `a strike needs its start, contact and return in that order (${start}, ${time}, ${end} s)`,
        fix: "name instants with from before at and at before to",
      });
    const units: readonly IAutoMovieSuperposeMinimumJerk.IUnit[] =
      props.corrections ?? [];
    const invalid: IAutoMovieSuperposeMinimumJerk.IUnit | undefined = units.find(
      (unit, i): boolean =>
        unit.start < start || unit.end !== time || unit.start >= time ||
        (i > 0 && unit.start <= units[i - 1]!.start),
    );
    if (invalid !== undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "corrections",
        value: `${invalid.start} to ${invalid.end}`,
        reason: `a correction starts in ascending order between ${start} s and the contact at ${time} s, where it ends`,
        fix: "order the correction starts within the delivery and end them at the contact",
      });
    const speed: number = prepareStrikeSpeed(context, props)(time);
    const arm: boolean = props.limb === "leftArm" || props.limb === "rightArm";
    const left: boolean = props.side === "left";
    const uses: IAutoMovieMotionHumanDefault.IUse[] = [];
    const variations: IAutoMovieMotionHumanVariation.IUse[] = [];
    const read: HumanReachTrajectoryRead = (
      arm ? prepareHumanReachTrajectoryArm : prepareHumanReachTrajectoryLeg
    )(context, {
      side: props.side,
      goal: props.goal,
      shape: "relaxed",
      opening: time,
      contact: time,
      back: 0,
      uses,
      variations,
      // With no bend named, the middle joint bends toward where the posture
      // so far holds it: the bend the limb has at `start`.
      bend: props.bend ?? {
        type: "pole",
        target: {
          type: "link",
          link: middleBone(arm, left),
        },
      },
    });
    const frame: IAutoMovieRigidTransform = prepareHumanFrame(
      context,
      props.goal.target,
    )().at(time);
    const direction: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineQuaternion.rotateVector(frame.rotation, props.through),
    );
    const travel: number = prepareMeasure(context, {
      limb: props.limb,
      side: props.side,
      target: props.goal.target,
      effector: props.goal.effector,
    })(time).travel;
    // The limb's three channels recruited proximal to distal as the
    // performer's skill recruits them (Putnam 1993): the effector's path, the
    // middle joint's swivel and the end's attitude, each with its own onset
    // and share of its excursion; the contact's instant and speed unchanged.
    const coordinated: IAutoMovieMotionHumanVariation.ICoordinated =
      AutoMovieMotionHumanVariation.coordination(context, {
        segments: CHANNELS,
        duration: time - start,
      });
    variations.push(...coordinated.uses);
    const windupRead: HumanReachTrajectoryRead | undefined =
      props.windup?.bend === undefined
        ? undefined
        : (arm
            ? prepareHumanReachTrajectoryArm
            : prepareHumanReachTrajectoryLeg)(
            context,
            {
              side: props.side,
              goal: props.goal,
              shape: "relaxed",
              opening: time,
              contact: time,
              back: 0,
              uses,
              variations,
              bend: props.windup.bend,
            },
          );
    const swivelled: (t: number) => number = prepareStaged(
      start + (coordinated.delays[1] ?? 0),
      time,
      coordinated.gains[1] ?? 1,
    );
    const turned: (t: number) => number = prepareStaged(
      start + (coordinated.delays[2] ?? 0),
      time,
      coordinated.gains[2] ?? 1,
    );
    const attitude: IAutoMovieQuaternion | undefined = props.windup?.rotation;
    const profile: IStrikeProfile =
      props.impact === undefined
        ? peaked(
            speed,
            Math.min((time - start) / 2, travel / speed) *
              (coordinated.gains[0] ?? 1),
            props.follow,
          )
        : landed(speed, props.impact, props.follow);
    const windup: number = time - profile.before;
    const through: number = time + profile.after;
    if (!(through < end))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "follow",
        value: props.follow,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: (props.follow * (end - time)) / profile.after,
          unit: "m",
        },
        reason: `the follow-through of ${props.follow} m ends ${profile.after} s after the contact, past the return at ${end} s`,
        fix: "shorten the follow-through, or move the return later",
      });
    if (!(windup > start))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "start",
        value: props.start,
        feasible: {
          kind: "range",
          minimum: -Infinity,
          maximum: windup,
          unit: "s",
        },
        reason: `the strike's run toward the contact starts ${profile.before} s before it, at ${windup} s, not after the strike opens at ${start} s`,
        fix: "open the strike earlier, or shorten the follow-through",
      });
    const correction: ReturnType<typeof prepareHumanStrikeCorrection> | undefined =
      units.length === 0
        ? undefined
        : prepareHumanStrikeCorrection(units, through, end);
    const shifts: readonly IAutoMovieVector3[] = correction === undefined
      ? []
      : [correction.at(windup), correction.at(time), correction.at(through)];
    function adjustment(t: number): IAutoMovieVector3 | undefined {
      return t === windup
        ? shifts[0]
        : t === time
          ? shifts[1]
          : t === through
            ? shifts[2]
            : undefined;
    }
    const trajectory: ITrajectory = {
      read: (
        posture: IAutoMovieMotionHumanPosture,
        t: number,
      ): IAutoMovieHumanLimbGoal => {
        const goal: IAutoMovieHumanLimbGoal = read(posture, t);
        const drive: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
          direction,
          profile.along(t - time),
        );
        const offset: IAutoMovieVector3 | undefined = adjustment(t);
        const shift: IAutoMovieVector3 = offset === undefined
          ? drive
          : AutoMovieEngineVector3.add(drive, offset);
        // The middle joint swivels from its wind-up bend toward the
        // contact's by its channel's share, a hint the fit bends toward.
        const bend: IAutoMovieVector3 =
          windupRead === undefined
            ? goal.bend
            : AutoMovieEngineVector3.prepareLerp(
                windupRead(posture, t).bend,
                goal.bend,
              )(swivelled(t));
        // The end turns from its wind-up attitude toward the contact's by its
        // channel's share, the effector point kept on the path, so the
        // contact's place and speed hold.
        const rotation: IAutoMovieQuaternion | undefined =
          attitude === undefined || goal.rotation === undefined
            ? goal.rotation
            : AutoMovieEngineQuaternion.prepareSlerp(
                attitude,
                goal.rotation,
              )(turned(t));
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
      start: Math.min(
        start + Math.min(coordinated.delays[0] ?? 0, (windup - start) / 2),
        units[0]?.start ?? Infinity,
      ),
      ready: windup,
      relax: through,
      end,
      keys: [
        { time: windup, type: "stop" },
        { time, type: "pass" },
        { time: through, type: "stop" },
      ],
    };
    return prepareHumanPart({
      tracks: [
        keyedLimb(context, {
          limb: props.limb,
          side: props.side,
          trajectory,
          end: props.phases.end,
          command: "AutoMovieMotionHumanReach.strike",
          position: (
            keys: readonly IHumanLimbKey[],
          ): IAutoMovieMotionHumanPreparedCurve => {
            if (correction === undefined)
              return prepareStrikePosition(keys, { windup, time, through, direction, profile });
            const committed: readonly IHumanLimbKey[] = keys.map((key): IHumanLimbKey => {
              const offset: IAutoMovieVector3 | undefined = adjustment(key.time);
              return offset === undefined ? key : {
                ...key,
                goal: { ...key.goal, point: AutoMovieEngineVector3.subtract(key.goal.point, offset) },
              };
            });
            return correction.add(prepareStrikePosition(committed, { windup, time, through, direction, profile }));
          },
        }).track,
      ],
      events: [{ name: "contact", time }],
      defaults: uses,
      variations,
    });
  }

  /**
   * A reach redirected to a new target at an instant: a minimum-jerk
   * submovement from the old target to the new added to the ongoing path on the
   * same clock (Flash and Henis 1991).
   *
   * The old target is where the limb's wrist or ankle stands at `time`: on the
   * goal the last part beneath holds for the limb then (`context.beneath`,
   * bound by `AutoMovieMotionHumanAuthoring.over`), else as the body is
   * entered. The submovement carries the limb's goal by the step from there to
   * the new target, minimum-jerk over `duration` from `time`, and keeps it to the
   * action's end; with no `duration`, the minimum-jerk time a daily reach takes
   * over that step at its peak speed (1.875 times the step over the peak).
   *
   * The part is one limb track on the limb from `time` to the action's end, keyed
   * at `time` and where the submovement ends: each key the goal beneath there,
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
    const start: number = props.phases.time(props.time);
    const beneath: IHumanLimbBeneath | undefined = prepareHumanLimbBeneath(
      context,
      props.limb,
    )(start);
    const entry: IHumanLimbKey["goal"] = goalAtEntry(
      context,
      props.limb,
      props.side,
    );
    const old: IAutoMovieVector3 =
      beneath === undefined ? entry.point : beneath.goal(start).world;
    const step: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      prepareHumanFrame(context, props.target)().at(start).position,
      old,
    );
    const duration: number =
      props.duration ?? straight(AutoMovieEngineVector3.length(step));
    // The submovement's share is 0 at its onset and 1 at its end, two stops
    // whose segment is the minimum-jerk quintic (Flash and Hogan 1985).
    const onsets: readonly ISubmovementKey[] =
      duration > 0
        ? [
            { time: start, weight: 0 },
            { time: start + duration, weight: 1 },
          ]
        : [{ time: start, weight: 1 }];
    const natural: (wrist: IAutoMovieVector3) => IAutoMovieVector3 | null =
      props.limb === "leftLeg" || props.limb === "rightLeg"
        ? (): null => null
        : prepareHumanNaturalBend(context, props.side);
    function key({ time, weight }: ISubmovementKey): IHumanLimbKey {
      const shift: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
        step,
        weight,
      );
      const held: IHumanLimbBeneathGoal | undefined = beneath?.goal(time);
      const world: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        held?.world ?? entry.point,
        shift,
      );
      const bend: IAutoMovieVector3 =
        natural(world) ?? AutoMovieEngineVector3.add(entry.bend, shift);
      const frame: IAutoMovieRigidTransform | undefined = held?.frame;
      const local: ((world: IAutoMovieVector3) => IAutoMovieVector3) | undefined =
        frame === undefined
          ? undefined
          : AutoMovieEngineRigidTransform.prepareLocalPoint(frame);
      return {
        // A goal beneath may still be moving at the onset, so the limb passes
        // through it there; the submovement ends at rest.
        type:
          weight === 0 &&
          beneath !== undefined &&
          beneath.track?.position.degree !== 0
            ? "pass"
            : "stop",
        time,
        goal: {
          point: local === undefined ? world : local(world),
          rotation: held?.rotation ?? entry.rotation,
          bend: local === undefined ? bend : local(bend),
        },
        pose: context.entry.pose,
        ...(frame === undefined ? {} : { frame }),
      };
    }
    return prepareHumanPart({
      tracks: [
        prepareHumanLimbTrack({
          start,
          end: props.phases.end,
          body: context.body,
          limb: props.limb,
          ...(beneath?.input === undefined
            ? {}
            : { input: beneath.input.name }),
          keys: onsets.map(key),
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
   * @param props The limb, the target and the margin.
   * @returns The reader of a second: the measurement, metres and degrees.
   */
  export function prepareMeasure(
    context: IAutoMovieMotionHumanActionContext,
    props: Omit<IAutoMovieMotionHumanReach.IMeasure, "time">,
  ): (t: number) => IAutoMovieMotionHumanReach.IMeasured {
    const read: (t: number) => IAutoMovieMotionHumanReach.IMeasuredFrame =
      prepareMeasured(context, props)(props.target);
    return (t: number): IAutoMovieMotionHumanReach.IMeasured =>
      read(t).measured;
  }

  /**
   * Prepare a reach measurement for a command that also needs the measured
   * target's world frame for its next stage.
   *
   * @param context The occurrence.
   * @param props The limb and its target.
   * @returns The reader of the target frame and reach at the same second.
   */
  export function prepareMeasureFrame(
    context: IAutoMovieMotionHumanActionContext,
    props: Omit<IAutoMovieMotionHumanReach.IMeasure, "time">,
  ): (t: number) => IAutoMovieMotionHumanReach.IMeasuredFrame {
    return prepareMeasured(context, props)(props.target);
  }

  /**
   * Prepare reach measurements for a world-space point supplied by the caller.
   *
   * @param context The occurrence and its entry posture.
   * @param props The limb, effector and reach margin.
   * @returns The measurement for each position, in metres and degrees.
   */
  export function prepareMeasurePoint(
    context: IAutoMovieMotionHumanActionContext,
    props: IMeasuring,
  ): (point: IAutoMovieVector3) => IAutoMovieMotionHumanReach.IMeasured {
    const measure = prepareMeasuredPoint(context, props);
    return (point) => measure(point).measured;
  }
}

/* A submovement's key: its second and how much of the step it has made. */
interface ISubmovementKey {
  time: number;
  weight: number;
}

/*
 * A strike's channel by the second: its gain of its excursion, minimum-jerk
 * from its onset to the contact.
 */
function prepareStaged(
  onset: number,
  end: number,
  gain: number,
): (t: number) => number {
  const length: number = Math.max(end - onset, 1e-9);
  const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (t: number): number => gain * share((t - onset) / length);
}

/* A limb's middle segment's bone. */
function middleBone(
  arm: boolean,
  left: boolean,
): "leftLowerArm" | "rightLowerArm" | "leftLowerLeg" | "rightLowerLeg" {
  return arm
    ? left
      ? "leftLowerArm"
      : "rightLowerArm"
    : left
      ? "leftLowerLeg"
      : "rightLowerLeg";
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
  followsPath?: boolean;

  /* Exact stage keys whose wrist placement comes from the contact fit. */
  contactKeys?: ReadonlySet<number>;
  fixedWristKeys?: ReadonlySet<number>;

  /*
   * The progress of the move from the entry onto the trajectory; minimum-jerk
   * when absent.
   */
  rise?: (ratio: number) => number;

  /*
   * The events the trajectory's strokes emit, in seconds since the action's
   * start; none when absent.
   */
  events?: readonly IAutoMovieMotionEvent[];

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
 * its opening and closing seconds, and the path's points at the smallest and the largest
 * size a pass can be drawn at, `count` per size.
 */
interface ITraced {
  index: number;
  frame: IAutoMovieMotionFrameTarget;
  effector: IAutoMovieMotionHumanEffector;
  start: number;
  end: number;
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
    "phases" | "stages" | "start" | "back"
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
  const start: number = props.start === undefined
    ? 0
    : phases.time(props.start);
  const back: number | undefined =
    props.back === undefined ? undefined : phases.time(props.back);
  let contactKeys: Set<number> | undefined;
  let fixedWristKeys: Set<number> | undefined;
  // Each stage leaves the second it ends at, the effector it moved and what it
  // adds to the trajectory to the next.
  const { holds, events, contacts, traces, rests }: IStageLeft = props.stages.reduce(
    (
      left: IStageLeft,
      stage: IAutoMovieMotionHumanReach.IStage<string>,
      i: number,
    ): IStageLeft => {
      const { previous, effector, holds } = left;
      const last: boolean = i === props.stages.length - 1;
      if (stage.type === "stroke") {
        const begins: number = phases.time(stage.start);
        const ends: number = phases.time(stage.end);
        const next: number = last
          ? (back ?? phases.end)
          : phases.time(props.stages[i + 1]!.start);
        if (
          !(
            previous < begins &&
            begins < ends &&
            (ends < next || (last && back === undefined))
          )
        )
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: "stages",
            value: `${i}: ${stage.start}-${stage.end}`,
            reason: `stroke stage ${i} is out of clock order: it runs from ${begins} s to ${ends} s, after ${previous} s and before ${next} s`,
            fix: "list the stages in clock order, each started after the one before is left",
          });
        const stroked: ReturnType<typeof humanStrokeArm> = humanStrokeArm(
          context,
          {
            stroke: stage.stroke,
            ...((stage.effector ?? effector) === undefined
              ? {}
              : { effector: (stage.effector ?? effector)! }),
            count: stage.count,
            start: begins,
            end: ends,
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
                opening: begins,
                contact: begins,
                back: 0,
                uses,
                variations,
              }),
          },
        );
        variations.push(...stroked.variations);
        uses.push(...stroked.uses);
        return {
          ...left,
          previous: ends,
          holds: [...holds, stroked.hold],
          events: [...left.events, ...stroked.events],
          rests: [...left.rests, ...stroked.stops],
        };
      }
      if (stage.type === "trace") {
        const begins: number = phases.time(stage.start);
        const ends: number = phases.time(stage.end);
        const next: number = last
          ? (back ?? phases.end)
          : phases.time(props.stages[i + 1]!.start);
        // A trace may open the instant the goal before it is reached: the
        // goal arrives at rest and the path leaves at rest, so the two join.
        const prior: IAutoMovieMotionHumanReach.IStage<string> | undefined =
          props.stages[i - 1];
        const joined: boolean = prior?.type === "goal";
        if (
          !(
            (previous < begins || (joined && previous === begins)) &&
            begins < ends &&
            (ends < next || (last && back === undefined))
          )
        )
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: "stages",
            value: `${i}: ${stage.start}-${stage.end}`,
            reason: `trace stage ${i} is out of clock order: it runs from ${begins} s to ${ends} s, after ${previous} s and before ${next} s`,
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
        const traced: IHumanTraceTimed = prepareHumanTraceTimed(
          context,
          {
            path: stage.path,
            frame: stage.frame,
            start: begins,
            end: ends,
            axis: `stages[${i}].end`,
            label: stage.end,
          },
        );
        uses.push(...traced.uses);
        if (traced.size.use !== undefined) variations.push(traced.size.use);
        const first: IAutoMovieVector3 = traced.local(begins);
        const spans: readonly humanTraceSurfaces.ISpan[] =
          humanTraceSurfaces.prepare(traced)(begins, ends);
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
          opening: begins,
          contact: begins,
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
        const framed: ReturnType<typeof prepareHumanFrame> = prepareHumanFrame(
          context,
          stage.frame,
        );
        const frozen: IAutoMovieRigidTransform | undefined =
          live ? undefined : framed().at(begins);
        const hold: IHumanReachTrajectoryHold = {
          start: begins,
          end: ends,
          read: (
            now: IAutoMovieMotionHumanPosture,
            t: number,
          ): IAutoMovieHumanLimbGoal => {
            const goal: IAutoMovieHumanLimbGoal = onset(now, t);
            const frame: IAutoMovieRigidTransform =
              frozen ?? framed((): IAutoMovieMotionHumanPosture => now).at(t);
            const shift: IAutoMovieVector3 =
              AutoMovieEngineQuaternion.rotateVector(
                frame.rotation,
                AutoMovieEngineVector3.subtract(traced.local(t), first),
              );
            return {
              ...goal,
              point: AutoMovieEngineVector3.add(goal.point, shift),
              bend: AutoMovieEngineVector3.add(goal.bend, shift),
            };
          },
        };
        return {
          ...left,
          previous: ends,
          effector: tracer,
          holds: [...holds, hold],
          rests: [...left.rests, ...humanTraceSurfaces.stops(spans, begins, ends)],
          contacts:
            stage.contact === undefined
              ? left.contacts
              : [
                  ...left.contacts,
                  ...prepareHumanTraceContacts(
                    stage.frame,
                    endBone(limb === "arm", side === "left"),
                  )(spans, phases.end),
                ],
          traces: [
            ...left.traces,
            {
              index: i,
              frame: stage.frame,
              effector: tracer,
              start: begins,
              end: ends,
              points: humanTraceExtremes(traced),
              count: traced.points.length,
            },
          ],
        };
      }
      if (stage.type !== "goal") return left;
      const reachTime: number = phases.time(stage.start);
      const leaveTime: number =
        stage.end === undefined
          ? last && back === undefined
            ? phases.end
            : reachTime
          : phases.time(stage.end);
      const next: number = last
        ? (back ?? phases.end)
        : phases.time(props.stages[i + 1]!.start);
      // Each stage is reached after the one before is left, and left before
      // the next is reached or the limb is back; a last stage the limb stays
      // on holds to the action's end.
      // A trace may open the instant this goal is reached (`trace` stage).
      const joined: boolean =
        !last && props.stages[i + 1]!.type === "trace" && leaveTime === next;
      const ordered: boolean =
        previous < reachTime &&
        reachTime <= leaveTime &&
        (leaveTime < next || joined || (last && back === undefined));
      if (!ordered)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: "stages",
          value: `${i}: ${stage.start}${stage.end === undefined ? "" : `-${stage.end}`}`,
          reason: `stage ${i} is out of clock order: it is reached at ${reachTime} s and left at ${leaveTime} s, after ${previous} s and before ${next} s`,
          fix: "list the stages in clock order, each reached after the one before is left",
        });
      const goal: Omit<IHumanReachTrajectoryGoal, "bend" | "back"> = {
        side,
        goal: stage.goal,
        shape,
        opening: reachTime,
        contact: reachTime,
        uses,
        variations,
      };
      const setback: number = stage.goal.setback ?? 0;
      const aimedFrom: number =
        reachTime - Math.min(straight(setback), (reachTime - previous) / 2);
      const approached: readonly IHumanReachTrajectoryHold[] =
        setback > 0
          ? [
              ...holds,
              {
                start: aimedFrom,
                end: aimedFrom,
                read: reader({ ...goal, back: setback }),
              },
            ]
          : holds;
      // The aimed move into the goal and its endpoint vary with the
      // performer, judged from where the trajectory stands before it on the
      // entry posture; the goal itself was judged on its nominal place.
      const nominal: HumanReachTrajectoryRead = reader({ ...goal, back: 0 });
      const held: IHumanReachTrajectoryHold | undefined = approached.at(-1);
      const before: IAutoMovieVector3 =
        held === undefined ? entry : held.read(posture, held.end).point;
      const arrival: IAutoMovieVector3 = nominal(posture, reachTime).point;
      const rotation: IAutoMovieQuaternion = prepareHumanFrame(
        context,
        stage.goal.target,
      )().at(reachTime).rotation;
      // A touch is met exactly at its instant: its endpoint draws no scatter,
      // and the arm planner meets the site there to the touch's precision
      // (`IAutoMovieHumanLimbGoal.touch`), so two hands meeting at one shared
      // contact meet each other, not each its own region of it.
      const touch: boolean = stage.touch === true;
      if (stage.fixedWrist === true) {
        if (
          !touch ||
          stage.goal.effector.type !== "hand" ||
          stage.goal.freedom?.type !== "fixed"
        )
          throw new AutoMovieMotionHumanRefusal({
            kind: "parameter",
            axis: `stages[${i}].fixedWrist`,
            value: true,
            reason: "an assigned wrist pose requires a fixed hand touch",
            fix: "give the hand touch fixed freedom",
          });
        (fixedWristKeys ??= new Set()).add(reachTime);
      }
      if (touch) {
        (contactKeys ??= new Set()).add(reachTime);
        if (stage.goal.effector.type === "hand") contactKeys.add(leaveTime);
      }
      if (touch)
        uses.push(
          AutoMovieMotionHumanDefaults.value(context, { key: "contact.touch" })
            .use,
        );
      const scattered: { offset: IAutoMovieVector3 } & {
        variations: readonly IAutoMovieMotionHumanVariation.IUse[];
      } = touch
        ? { offset: { x: 0, y: 0, z: 0 }, variations: [] }
        : humanReachVariationScatter(context, {
            goal: stage.goal,
            rotation,
            from: before,
            to: arrival,
            channel: `${side}/${i}`,
          });
      variations.push(...scattered.variations);
      const shift: IAutoMovieVector3 = scattered.offset;
      const aimed: ReturnType<typeof prepareHumanReachVariationAimed> =
        prepareHumanReachVariationAimed(context, {
          goal: stage.goal,
          rotation,
          from: before,
          to: arrival,
          start: held === undefined ? start : held.end,
          end: reachTime,
        });
      uses.push(...aimed.uses);
      variations.push(...aimed.variations);
      const progress: (ratio: number) => number = aimed.progress;
      const reached: IHumanReachTrajectoryHold = {
        start: reachTime,
        end: leaveTime,
        read: touch
          ? (
              now: IAutoMovieMotionHumanPosture,
              t: number,
            ): IAutoMovieHumanLimbGoal => {
              const placed: IAutoMovieHumanLimbGoal = nominal(now, t);
              return t === reachTime ? { ...placed, touch: true } : placed;
            }
          : (
              now: IAutoMovieMotionHumanPosture,
              t: number,
            ): IAutoMovieHumanLimbGoal => {
              const placed: IAutoMovieHumanLimbGoal = nominal(now, t);
              return {
                ...placed,
                point: AutoMovieEngineVector3.add(placed.point, shift),
                bend: AutoMovieEngineVector3.add(placed.bend, shift),
              };
            },
        progress,
      };
      const retreat: number = stage.goal.retreat ?? 0;
      const clearTime: number =
        leaveTime + Math.min(straight(retreat), (next - leaveTime) / 2);
      const retreats: boolean = retreat > 0 && leaveTime < next;
      return {
        ...left,
        previous: retreats ? clearTime : leaveTime,
        effector: stage.goal.effector,
        holds: [
          ...approached,
          reached,
          ...(retreats
            ? [
                {
                  start: clearTime,
                  end: clearTime,
                  read: reader({ ...goal, back: retreat }),
                },
              ]
            : []),
        ],
      };
    },
    {
      previous: start,
      effector: undefined,
      holds: [],
      events: [],
      contacts: [],
      traces: [],
      rests: [],
    },
  );
  const first: IHumanReachTrajectoryHold = holds[0]!;
  return {
    read: prepareHumanReachTrajectory(holds),
    start,
    ready: first.start,
    // Each stage is reached and left at rest, so its ends are stops.
    keys: [
      ...new Set([
        ...holds.flatMap(({ start, end }: IHumanReachTrajectoryHold): number[] => [
          start,
          end,
        ]),
        ...rests,
      ]),
    ]
      .sort((a: number, b: number): number => a - b)
      .map((time: number): ITrajectoryKey => ({ time, type: "stop" })),
    followsPath: rests.length !== 0,
    ...(contactKeys === undefined ? {} : { contactKeys }),
    ...(fixedWristKeys === undefined ? {} : { fixedWristKeys }),
    relax: back === undefined ? phases.end : holds[holds.length - 1]!.end,
    ...(back === undefined ? {} : { end: back }),
    ...(first.progress === undefined ? {} : { rise: first.progress }),
    events,
    contacts,
    traces,
  };
}

/*
 * What a stage leaves to the next: when it ends, the effector it moved, and the
 * holds, events, contacts and traces so far.
 */
interface IStageLeft {
  previous: number;
  effector: IAutoMovieMotionHumanEffector | undefined;
  holds: readonly IHumanReachTrajectoryHold[];
  events: readonly IAutoMovieMotionEvent[];
  contacts: readonly IAutoMovieMotionHumanContactWindow[];
  traces: readonly ITraced[];
  rests: readonly number[];
}

/* A bare body contact whose hand attitude is a preference. */
function bareContact(
  context: IAutoMovieMotionHumanActionContext,
  goal: IAutoMovieMotionHumanEffectorGoal,
): boolean {
  return (
    goal.effector.type === "hand" &&
    goal.align === "contact" &&
    goal.freedom === undefined &&
    goal.tolerance?.rotation === undefined &&
    (humanReachTrajectoryOwn(context, goal.target) !== undefined ||
      humanReachTrajectoryPartner(context, goal.target) !== undefined)
  );
}

/* A limb's end bone. */
function endBone(
  arm: boolean,
  left: boolean,
): "leftHand" | "rightHand" | "leftFoot" | "rightFoot" {
  return arm
    ? left
      ? "leftHand"
      : "rightHand"
    : left
      ? "leftFoot"
      : "rightFoot";
}

/*
 * The minimum-jerk time a daily reach takes over a straight stretch at its
 * peak speed: 1.875 times the stretch over the peak.
 */
function straight(metres: number): number {
  return (1.875 * metres) / HUMAN_ARM_PLANNED_PEAK;
}

/*
 * The recourse of every goal stage beyond the arm's reach within its margin at
 * its arrival on the displayed body beneath, climbing the ladder in order:
 * a lean is listed for the
 * trunk's one lean of the arm's goals (`AutoMovieMotionHumanTrunk.within`), from the stage's reach to the upright instant (the arm's return,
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
 * the goal.
 */
function recourse(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanReach.IArm<string>,
  trajectory: ITrajectory,
  uses: IAutoMovieMotionHumanDefault.IUse[],
): readonly IAutoMovieMotionHumanPreparedPart[] {
  const arm: IAutoMovieMotionHumanReach.Limb =
    props.side === "left" ? "leftArm" : "rightArm";
  const upright: number =
    props.upright === undefined
      ? (trajectory.end ?? props.phases.end)
      : props.phases.time(props.upright);
  if (props.upright !== undefined && upright < trajectory.relax)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "upright",
      value: props.upright,
      reason: `the body is upright at ${upright} s, before the arm leaves its last goal at ${trajectory.relax} s`,
      fix: "name an upright instant at or after the last stage's leave",
    });
  // What every stage of the act climbs: the rungs an act states, or the
  // defaults'.
  const stated: boolean = props.recourse !== undefined;
  const valued: IAutoMovieMotionHumanDefault.IValued | undefined = stated
    ? undefined
    : AutoMovieMotionHumanDefaults.value(context, { key: "reach.recourse" });
  const ladder: readonly IAutoMovieMotionHumanDefault.Recourse[] =
    props.recourse ??
    (Array.isArray(valued?.value)
      ? (valued.value as readonly IAutoMovieMotionHumanDefault.Recourse[])
      : []);
  const leanable: boolean = ladder.some(
    (rung: IAutoMovieMotionHumanDefault.Recourse): boolean => rung === "lean",
  );
  const uprightName: string = props.upright ?? props.back ?? "end";
  const beneath: (t: number) => IAutoMovieMotionHumanPosture =
    prepareHumanBeneath(context);
  const check: ReturnType<typeof prepareCheckHumanReach> =
    prepareCheckHumanReach(context.body, arm);
  let fixedFit: ReturnType<typeof prepareFitHumanFixedWrist> | undefined;
  let assemble: ReturnType<typeof prepareAssembleHumanPosture> | undefined;
  let lowerFixed: ReturnType<typeof prepareFixedHumanReachLower> | undefined;
  const rising: (gap: IGap) => number | null = prepareRising(context);
  const turning: (gap: IGap) => number | null = prepareTurning(context);
  function climbed(so: IClimb): IClimb {
    return { ...so, climbed: true };
  }
  // The trunk has one owner per act, so each rung recruits it once: as deep
  // and as far as its farthest goal needs, from the first goal it serves to
  // the upright instant.
  function recruit(
    known: IRecruit | undefined,
    amount: number,
    from: string,
    opening: number,
    arrival: number,
    leave: number,
  ): IRecruit {
    if (known === undefined)
      return {
        amount,
        from,
        rise: arrival - opening,
        fall: Math.max(0, upright - Math.max(leave, arrival)),
      };
    return Math.abs(amount) > Math.abs(known.amount)
      ? { ...known, amount }
      : known;
  }
  const climb: IClimb = props.stages.reduce(
    (
      so: IClimb,
      stage: IAutoMovieMotionHumanReach.IStage<string>,
      i: number,
    ): IClimb => {
      // A traced path's farthest point is offered to the act's lean over the
      // trace, as a goal's target is, so the whole path stays within reach.
      if (stage.type === "trace") {
        const trace: ITraced = trajectory.traces![so.traces]!;
        const passed: IClimb = {
          ...so,
          traces: so.traces + 1,
          opened: trace.end,
          openedName: stage.end,
        };
        if (!(stated && leanable)) {
          const posture: IAutoMovieMotionHumanPosture = beneath(trace.start);
          const frame: IAutoMovieRigidTransform = prepareHumanFrame(
            context,
            trace.frame,
          )(() => posture).at(trace.start);
          const shoulder: IAutoMovieVector3 = check(posture, frame.position).root;
          const reach: number = admittedReach(
            context,
            {
              limb: arm,
              side: props.side,
              effector: trace.effector,
              ...(leanable ? {} : { margin: { type: "share", share: 1 } }),
            },
            uses,
          );
          let missed: boolean = false;
          for (const [index, point] of trace.points.entries()) {
            const distance: number = AutoMovieEngineVector3.distance(
              shoulder,
              humanTracePlace(frame, point),
            );
            if (distance <= reach) continue;
            missed = true;
            if (leanable) break;
            const k: number = index % trace.count;
            throw new AutoMovieMotionHumanRefusal({
              kind: "reach",
              axis: `stages[${trace.index}].path.points[${k}]`,
              value: distance,
              feasible: { kind: "range", minimum: 0, maximum: reach, unit: "m" },
              reason: `at ${trace.start} s, point ${k} lies ${mm(distance)} mm from the ${props.side} shoulder, beyond the arm's ${mm(reach)} mm`,
              fix: "move the path or the performer nearer, so every point is within the arm's reach at the path's smallest and largest drawn size",
            });
          }
          if (!missed) return passed;
        }
        const read: IClimb = stated ? passed : climbed(passed);
        // Every point of the path, at either size a pass can be drawn at,
        // is kept within reach by the one lean: a lean that brings the
        // farthest point in may carry another out.
        return {
          ...read,
          leans: [
            ...read.leans,
            ...pointsOf(trace).map(
              (
                goal: IAutoMovieMotionHumanEffectorGoal,
              ): IAutoMovieMotionHumanTrunk.IWithinLean => ({
                goal,
                side: props.side,
                start: so.opened,
                time: trace.start,
                holdEnd: trace.end,
                end: Math.max(upright, trace.end),
              }),
            ),
          ],
        };
      }
      if (stage.type !== "goal") return so;
      const reachTime: number = props.phases.time(stage.start);
      const leaveTime: number =
        stage.end === undefined ? reachTime : props.phases.time(stage.end);
      // A last stage the arm stays on holds its goal to the action's end
      // (`trajectory.relax`), so the lean serving it holds as long. Its need is
      // read at the arrival alone and kept, as a hold whose base and goal are
      // fixed keeps its pose (`IWithinLean.readEnd`).
      const kept: boolean =
        stage.end === undefined &&
        i === props.stages.length - 1 &&
        trajectory.end === undefined;
      const goal: IAutoMovieMotionHumanReachGoalStage<string>["goal"] =
        stage.goal;
      const leaning: IAutoMovieMotionHumanTrunk.IWithinLean = {
        goal,
        side: props.side,
        start: so.opened,
        time: reachTime,
        holdEnd: kept ? trajectory.relax : Math.max(reachTime, leaveTime),
        ...(kept ? { readEnd: reachTime } : {}),
        end: Math.max(upright, kept ? trajectory.relax : leaveTime),
      };
      const passed: IClimb = {
        ...so,
        opened: leaveTime,
        openedName: stage.end ?? stage.start,
      };
      const own: boolean =
        humanReachTrajectoryLive(context, goal.target) &&
        humanReachTrajectoryPartner(context, goal.target) === undefined;
      if (!own && stated && ladder[0] === "lean")
        return { ...passed, leans: [...passed.leans, leaning] };
      // A fixed touch lies at a wrist with an assigned turn. Its grip offset
      // extends the limb only in the direction that turn gives it.
      const fixedWrist: boolean = stage.fixedWrist === true;
      const baseTime: number = fixedWrist
        ? humanOutgoingTrackSecond(reachTime, props.phases.end)
        : reachTime;
      const posture: IAutoMovieMotionHumanPosture = (
        so.fixedLower === undefined
          ? beneath
          : prepareHumanBeneath(withParts(context, [so.fixedLower]))
      )(baseTime);
      const fixed: IAutoMovieHumanLimbGoal | undefined = fixedWrist
        ? trajectory.read(posture, reachTime)
        : undefined;
      let target: IAutoMovieVector3;
      if (fixed !== undefined) target = fixed.point;
      else {
        const frame: IAutoMovieRigidTransform = prepareHumanFrame(
          context,
          goal.target,
        )(() => posture).at(reachTime);
        target =
          goal.offset === undefined
            ? frame.position
            : AutoMovieEngineRigidTransform.preparePoint(frame)(
                goal.offset.position,
              );
      }
      const { root: shoulder, distance }: IAutoMovieMotionHumanReach.ICheck =
        check(posture, target);
      const reach: number = admittedReach(
        context,
        {
          limb: arm,
          side: props.side,
          effector: fixedWrist
            ? { type: "hand", side: props.side, surface: "wrist" }
            : goal.effector,
          ...(goal.margin === undefined ? {} : { margin: goal.margin }),
        },
        uses,
      );
      if (
        distance <= reach &&
        (fixed === undefined ||
          (fixedFit ??= prepareFitHumanFixedWrist(context.body, props.side))(
            (assemble ??= prepareAssembleHumanPosture(context.body))(posture).pose,
            fixed,
            [],
          ).held)
      )
        return passed;
      const on: IClimb = own ? passed : climbed(passed);
      const gap: IGap = { shoulder, target, reach, pivot: posture.root };
      const above: boolean = gap.target.y > gap.shoulder.y;
      for (const rung of own ? [] : ladder) {
        if (rung === "lean")
          return {
            ...on,
            leans: [...on.leans, leaning],
          };
        if (rung === "lower") {
          if (on.fixedLower !== undefined) continue;
          if (fixed !== undefined) {
            const part = (lowerFixed ??= prepareFixedHumanReachLower(
              context,
              props.side,
              (fixedFit ??= prepareFitHumanFixedWrist(context.body, props.side)),
            ))(
              {
                phases: props.phases,
                start: so.openedName,
                end: uprightName,
                rise: reachTime - so.opened,
                fall: Math.max(0, upright - Math.max(leaveTime, reachTime)),
              },
              reachTime,
              baseTime,
              reach,
              trajectory.read,
            );
            if (part !== undefined)
              return { ...on, lower: undefined, fixedLower: part };
            continue;
          }
          const drop: number | null = above
            ? null
            : prepareHumanTrunkReachLower(reach)(gap);
          if (drop === null) continue;
          return {
            ...on,
            lower: recruit(
              on.lower,
              drop,
              so.openedName,
              so.opened,
              reachTime,
              leaveTime,
            ),
          };
        }
        if (rung === "turn") {
          const yaw: number | null = turning(gap);
          if (yaw === null) continue;
          return {
            ...on,
            turn: recruit(
              on.turn,
              yaw,
              so.openedName,
              so.opened,
              reachTime,
              leaveTime,
            ),
          };
        }
        if (rung === "step") {
          if (on.stepped !== undefined) return on;
          const stance: IAutoMovieMotionHumanStep.IStance =
            AutoMovieMotionHumanStep.stance(context, {
              goals: [stage.goal],
              candidates: ["stay", "step"],
            });
          if (stance.candidate === "stay") continue;
          return {
            ...on,
            stepped: { root: stance.root, from: so.openedName, to: stage.start },
          };
        }
        // A rise onto the toes only lifts the shoulder.
        if (rung === "rise") {
          const angle: number | null = above ? rising(gap) : null;
          if (angle === null) continue;
          return {
            ...on,
            risen:
              on.risen === undefined
                ? {
                    angle,
                    from: so.openedName,
                    peak: stage.start,
                    until: stage.end ?? stage.start,
                  }
                : { ...on.risen, angle: Math.max(on.risen.angle, angle) },
          };
        }
      }
      const attitude: boolean = fixed !== undefined && distance <= reach;
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: `stages[${i}].goal.target`,
        value: attitude ? undefined : distance,
        feasible: attitude
          ? null
          : { kind: "range", minimum: 0, maximum: reach, unit: "m" },
        reason: attitude
          ? `at ${reachTime} s no available recourse places the ${props.side} wrist at the fixed contact's attitude`
          : `at ${reachTime} s the ${props.side} arm reaches ${mm(reach)} mm from the displayed shoulder within its margin, and the target lies ${mm(distance)} mm away with no recourse left to close the gap`,
        fix: attitude
          ? "allow a supporting body adjustment or choose another contact"
          : "bring the target nearer, widen the margin, or add a rung such as lean to the recourse",
      });
    },
    {
      opened: trajectory.start,
      openedName: props.start ?? "start",
      traces: 0,
      climbed: false,
      leans: [],
    },
  );
  const parts: IAutoMovieMotionHumanPreparedPart[] = [];
  const { lower, fixedLower, turn, risen, stepped } = climb;
  if (fixedLower !== undefined) parts.push(fixedLower);
  else if (lower !== undefined)
    parts.push(
      AutoMovieMotionHumanTrunk.crouch(context, {
        phases: props.phases,
        start: lower.from,
        end: uprightName,
        rise: lower.rise,
        fall: lower.fall,
        depth: lower.amount,
        pitch: 0,
      }),
    );
  if (turn !== undefined)
    parts.push(
      AutoMovieMotionHumanTrunk.turn(context, {
        phases: props.phases,
        start: turn.from,
        end: uprightName,
        rise: turn.rise,
        fall: turn.fall,
        by: { type: "yaw", degrees: turn.amount },
      }),
    );
  if (risen !== undefined)
    for (const foot of ["left", "right"] as const)
      parts.push(
        AutoMovieMotionHumanFoot.rock(context, {
          phases: props.phases,
          side: foot,
          point: "ball",
          angle: risen.angle,
          start: risen.from,
          peak: risen.peak,
          holdEnd: risen.until,
          end: uprightName,
        }),
      );
  if (stepped !== undefined)
    parts.push(
      AutoMovieMotionHumanStep.toward(context, {
        phases: props.phases,
        target: { type: "world", transform: stepped.root },
        start: stepped.from,
        end: stepped.to,
      }),
    );
  if (climb.leans.length !== 0)
    parts.push(
      AutoMovieMotionHumanTrunk.within(withParts(context, parts), {
        leans: climb.leans,
      }),
    );
  // The prepared body owns the ladder it used, including when a caller rebinds the arm.
  const first = parts[0];
  if (climb.climbed && valued !== undefined && first !== undefined)
    parts[0] = { ...first, defaults: [...first.defaults, valued.use] };
  return parts;
}

/*
 * How far an act's stages have climbed their recourse: the instant the next
 * stage leaves from, the traces passed, whether the defaults' ladder was read,
 * the leans and the stages they were offered for, and what the trunk and the
 * base do once for the act.
 */
interface IClimb {
  opened: number;
  openedName: string;
  traces: number;
  climbed: boolean;
  leans: readonly IAutoMovieMotionHumanTrunk.IWithinLean[];
  lower?: IRecruit | undefined;
  fixedLower?: IAutoMovieMotionHumanPreparedPart;
  turn?: IRecruit;
  risen?: IRisen;
  stepped?: IStepped;
}

/* The current context with the reach's recruited parts beneath the limb. */
function withParts(
  context: IAutoMovieMotionHumanActionContext,
  parts: readonly IAutoMovieMotionHumanPreparedPart[],
): IAutoMovieMotionHumanActionContext {
  return parts.length === 0
    ? context
    : { ...context, beneath: [...(context.beneath ?? []), ...parts] };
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
function prepareRising(
  context: IAutoMovieMotionHumanActionContext,
): (gap: IGap) => number | null {
  const ball: IAutoMovieVector3 = context.body.surfaces.sockets.ballLeft.point;
  const d: number = Math.hypot(ball.x, ball.z);
  const e: number = -ball.y;
  const lever: number = Math.hypot(d, e);
  const laid: number = Math.atan2(e, d);
  const flexion: IAutoMovieMotionHumanLimits.IRange | undefined =
    AutoMovieMotionHumanLimits.of(context).joints.leftFoot?.flexion;
  const room: number =
    flexion === undefined
      ? Infinity
      : Math.max(Math.abs(flexion.minimum), Math.abs(flexion.maximum));
  return (gap: IGap): number | null => {
    const v: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      gap.target,
      gap.shoulder,
    );
    const across: number = v.x * v.x + v.z * v.z;
    if (across >= gap.reach * gap.reach) return null;
    const lift: number = v.y - Math.sqrt(gap.reach * gap.reach - across);
    if (!(lift > 0)) return null;
    if (lift + e > lever) return null;
    const degrees: number =
      ((Math.asin((lift + e) / lever) - laid) * 180) / Math.PI;
    return degrees > 0 && degrees <= room ? degrees : null;
  };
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
function prepareTurning(
  context: IAutoMovieMotionHumanActionContext,
): (gap: IGap) => number | null {
  // The trunk turns by its lumbar and thoracic twist
  // (`AutoMovieMotionHumanTrunk.turn`), each within its range.
  const { spine, chest }: IAutoMovieMotionHumanLimits["joints"] =
    AutoMovieMotionHumanLimits.of(context).joints;
  const twists: readonly IAutoMovieMotionHumanLimits.IRange[] = [
    spine?.twist,
    chest?.twist,
  ].flatMap((twist: IAutoMovieMotionHumanLimits.IRange | undefined) =>
    twist === undefined ? [] : [twist],
  );
  const leftRoom: number = twists.reduce(
    (sum: number, twist: IAutoMovieMotionHumanLimits.IRange): number =>
      sum + twist.maximum,
    0,
  );
  const rightRoom: number = twists.reduce(
    (sum: number, twist: IAutoMovieMotionHumanLimits.IRange): number =>
      sum + -twist.minimum,
    0,
  );
  return (gap: IGap): number | null => {
    const r: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      gap.shoulder,
      gap.pivot,
    );
    const v: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      gap.target,
      gap.pivot,
    );
    const rh: number = Math.hypot(r.x, r.z);
    const vh: number = Math.hypot(v.x, v.z);
    if (rh === 0 || vh === 0) return null;
    const vy: number = gap.target.y - gap.shoulder.y;
    const c: number =
      (vh * vh + rh * rh + vy * vy - gap.reach * gap.reach) / (2 * vh * rh);
    if (c > 1) return null;
    const raw: number = Math.atan2(v.x, v.z) - Math.atan2(r.x, r.z);
    const phi: number =
      raw - 2 * Math.PI * Math.round(raw / (2 * Math.PI));
    const turn: number =
      Math.sign(phi) * Math.max(0, Math.abs(phi) - Math.acos(Math.max(-1, c)));
    const degrees: number = (turn * 180) / Math.PI;
    if (degrees === 0) return null;
    return Math.abs(degrees) <= (degrees > 0 ? leftRoom : rightRoom)
      ? degrees
      : null;
  };
}

/*
 * Millimetres to the unit, for a refusal's reason.
 */
function mm(metres: number): string {
  return (1000 * metres).toFixed(0);
}

/*
 * A limb's goal as the body is entered: its end joint's place and turn, and
 * its middle joint's place as the bend.
 */
function goalAtEntry(
  context: IAutoMovieMotionHumanActionContext,
  limb: IAutoMovieMotionHumanReach.Limb,
  side: AutoMovieHumanSide,
): IHumanLimbKey["goal"] {
  const arm: boolean = limb === "leftArm" || limb === "rightArm";
  const left: boolean = side === "left";
  const endName: AutoMovieHumanoidBone = endBone(arm, left);
  const middle: AutoMovieHumanoidBone = middleBone(arm, left);
  const bones: IAutoMovieResolvedBones = preparePoseBones(context.body, [
    endName,
    middle,
  ])(context.entry.pose);
  const end: IAutoMovieResolvedBone = bones[AutoMovieEngineBoneIndex[endName]]!;
  return {
    point: end.worldPosition,
    rotation: end.worldRotation,
    bend: bones[AutoMovieEngineBoneIndex[middle]]!.worldPosition,
  };
}

/*
 * A limb keyed along its trajectory, and the live input its goal rides.
 */
interface IKeyedLimb {
  track: IAutoMovieMotionHumanPreparedLimb;
  inputs: IAutoMovieMotionHumanPreparedInput[];
}

/** The entry observation for fitting and the matching target for playback. */
interface IReachObservation {
  nominal: IAutoMovieMotionHumanActionContext;
  target: IAutoMovieMotionFrameTarget;
  reference: IAutoMovieRigidTransform;
  fit?: IObservedReachFit;
}

/** The observed frame during preparation of the played stroke. */
interface IObservedReachFit {
  last: number;
  delta(
    posture: IAutoMovieMotionHumanPosture,
    time: number,
  ): IAutoMovieRigidTransform | undefined;
}

/** Bind the prop for an observed Touch's first hold or back-and-forth stroke. */
function prepareReachObservation(
  context: IAutoMovieMotionHumanActionContext,
  props: Pick<IAutoMovieMotionHumanReach.IArm<string>, "phases" | "stages">,
): IReachObservation | undefined {
  if (
    !("tracking" in context.params && context.params.tracking === "observed")
  )
    return undefined;
  const stage: IAutoMovieMotionHumanReach.IStage<string> | undefined =
    props.stages[0];
  const goal: IAutoMovieMotionHumanEffectorGoal | undefined =
    stage?.type === "goal"
      ? stage.goal
      : stage?.type === "stroke" && stage.stroke.type === "between"
        ? stage.stroke.from
        : undefined;
  if (goal?.track !== "live" || goal.delay !== 0) return undefined;
  const target: IAutoMovieMotionFrameTarget = goal.target;
  const entity: string | undefined = humanReachEntityOf(context, target);
  if (entity === undefined) return undefined;
  const nominal: IAutoMovieMotionHumanActionContext =
    prepareHumanReachObservation(context, entity);
  const reference: IAutoMovieRigidTransform = prepareHumanFrame(
    nominal,
    target,
  )().at(0);
  const fit: IObservedReachFit | undefined =
    context.settled === true
      ? prepareObservedReachFit(context, target, reference, props.phases)
      : undefined;
  return {
    nominal,
    target,
    reference,
    ...(fit === undefined ? {} : { fit }),
  };
}

/** Prepare the change of frame at the stroke keys that the action plays. */
function prepareObservedReachFit(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget,
  reference: IAutoMovieRigidTransform,
  phases: IAutoMovieMotionHumanPhases<string>,
): IObservedReachFit | undefined {
  const cut: IAutoMovieMotionHumanActionContext.ICut | undefined = context.cut;
  const last: number | undefined =
    cut?.event !== undefined
      ? phases.events().find(
          ({ name }: IAutoMovieMotionEvent): boolean => name === cut.event,
        )?.time
      : phases.end * (cut?.ratio ?? 1);
  if (last === undefined) return undefined;
  const live: ReturnType<typeof prepareLiveHumanFrame> =
    prepareLiveHumanFrame(context, target);
  const inverse: IAutoMovieRigidTransform =
    AutoMovieEngineRigidTransform.inverse(reference);
  return {
    last,
    delta(posture, time): IAutoMovieRigidTransform | undefined {
      const current: IAutoMovieRigidTransform = live.at(
        (): IAutoMovieMotionHumanPosture => posture,
        time,
      );
      const a: IAutoMovieQuaternion = current.rotation;
      const b: IAutoMovieQuaternion = reference.rotation;
      return a.x === b.x &&
        a.y === b.y &&
        a.z === b.z &&
        a.w === b.w &&
        AutoMovieEngineVector3.equals(current.position, reference.position)
        ? undefined
        : AutoMovieEngineRigidTransform.prepareCompose(current)(inverse);
    },
  };
}

/*
 * A limb keyed along its trajectory: at rest on its entry goal at the
 * trajectory's start, on the trajectory's goal at each of its keys, read on the
 * body beneath at the key's second, and back on its entry goal at its end, each key
 * fitted once (`prepareHumanLimbTrack`). A goal that leaves the hand's turn
 * free keeps the entry's. A goal on a limb's own bone or on one independently
 * moving prop site is held in that frame and carried by the live input.
 */
function keyedLimb(
  context: IAutoMovieMotionHumanActionContext,
  props: {
    limb: IAutoMovieMotionHumanReach.Limb;
    side: AutoMovieHumanSide;
    trajectory: ITrajectory;
    end: number;
    command: string;
    position?: IHumanLimbTrackKeys["position"];
    entry?: IHumanLimbKey["goal"];
    on?: AutoMovieHumanoidBone;
    movingSite?: IAutoMovieMotionFrameTargetSite;
    observation?: IReachObservation;
    wristAngles?: true;
  },
): IKeyedLimb {
  const entry: IHumanLimbKey["goal"] =
    props.entry ?? goalAtEntry(context, props.limb, props.side);
  const trajectory: ITrajectory = props.trajectory;
  const keys: ITrajectoryKey[] = [
    { time: trajectory.start, type: "stop" as const },
    ...trajectory.keys,
    ...(trajectory.end === undefined
      ? []
      : [{ time: trajectory.end, type: "stop" as const }]),
  ].filter(
    (key: ITrajectoryKey, i: number, all: ITrajectoryKey[]): boolean =>
      i === 0 || key.time > all[i - 1]!.time,
  );
  const target: IAutoMovieMotionFrameTarget | undefined =
    props.on === undefined
      ? props.movingSite
      : { type: "link", link: props.on };
  const input: IAutoMovieMotionHumanPreparedInput | undefined =
    target === undefined
      ? undefined
      : {
          name: props.side === "left" ? "reach.left.on" : "reach.right.on",
          target,
        };
  const ridden: ReturnType<typeof prepareRidden> | undefined =
    input === undefined ? undefined : prepareRidden(context, input);
  const observedFit: IObservedReachFit | undefined = props.observation?.fit;
  const check: ReturnType<typeof prepareCheckHumanReach> | undefined =
    observedFit === undefined
      ? undefined
      : prepareCheckHumanReach(context.body, props.limb);
  const under: (t: number) => IAutoMovieMotionHumanPosture =
    prepareHumanBeneath(context);
  const assemble: ReturnType<typeof prepareAssembleHumanPosture> =
    prepareAssembleHumanPosture(context.body);
  const { share }: ReturnType<typeof AutoMovieEngineMotionSampling.prepareMinimumJerk> =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const blend: ReturnType<typeof prepareHumanReachTrajectoryBlend> =
    prepareHumanReachTrajectoryBlend();
  const rise: (ratio: number) => number = trajectory.rise ?? share;
  function goalAt(
    posture: IAutoMovieMotionHumanPosture,
    time: number,
  ): IHumanLimbKey["goal"] {
    if (time === trajectory.start || time === trajectory.end) return entry;
    let goal: IAutoMovieHumanLimbGoal;
    if (time < trajectory.ready)
      goal = blend(
        entry,
        trajectory.read(posture, trajectory.ready),
        rise((time - trajectory.start) / (trajectory.ready - trajectory.start)),
      );
    else if (trajectory.end !== undefined && time > trajectory.relax)
      goal = blend(
        trajectory.read(posture, trajectory.relax),
        entry,
        share((time - trajectory.relax) / (trajectory.end - trajectory.relax)),
      );
    else goal = trajectory.read(posture, time);
    return { ...goal, rotation: goal.rotation ?? entry.rotation };
  }
  function keyAt(key: ITrajectoryKey): IHumanLimbKey {
    const posture: IAutoMovieMotionHumanPosture = under(
      humanOutgoingTrackSecond(key.time, props.end),
    );
    const goal: IHumanLimbKey["goal"] = goalAt(posture, key.time);
    const placed: IHumanLimbKey = {
      ...key,
      goal,
      pose: context.beneath?.length ? assemble(posture).pose : context.entry.pose,
      ...(trajectory.fixedWristKeys?.has(key.time) === true
        ? { fixedWrist: true }
        : {}),
      ...(props.observation === undefined &&
      goal.contact !== undefined &&
      trajectory.contactKeys?.has(key.time) === true
        ? { retainFittedWrist: true }
        : {}),
    };
    if (ridden !== undefined) {
      const frame: IAutoMovieRigidTransform = ridden.frame(posture, key.time);
      return { ...placed, goal: ridden.local(placed.goal, frame), frame };
    }
    // The track keeps its nominal wrist curve for live input following.
    // Fit the swivel and twist of a played stroke key on its displaced goal.
    if (
      observedFit === undefined ||
      check === undefined ||
      key.time <= trajectory.ready ||
      key.time > trajectory.relax ||
      key.time > observedFit.last
    )
      return placed;
    const frame: IAutoMovieRigidTransform | undefined = observedFit.delta(
      posture,
      key.time,
    );
    if (frame === undefined) return placed;
    const point: IAutoMovieVector3 =
      AutoMovieEngineRigidTransform.preparePoint(frame)(placed.goal.point);
    // Leave a site past the arm's reach for settled contact verification.
    return check(posture, point).shortfall > 0 ? placed : { ...placed, frame };
  }
  const times: readonly ITrajectoryKey[] =
    trajectory.followsPath !== true
      ? keys
      : prepareHumanPathKeys(
          (time: number): IAutoMovieRigidTransform => {
            const posture: IAutoMovieMotionHumanPosture = under(time);
            const goal: IHumanLimbKey["goal"] = goalAt(posture, time);
            const local: IHumanLimbKey["goal"] =
              ridden === undefined
                ? goal
                : ridden.local(goal, ridden.frame(posture, time));
            return { position: local.point, rotation: local.rotation };
          },
          keys.map((key: ITrajectoryKey): number => key.time),
        );
  const track: IAutoMovieMotionHumanPreparedLimb = prepareHumanLimbTrack({
    start: trajectory.start,
    end: trajectory.end ?? props.end,
    body: context.body,
    limb: props.limb,
    ...(input === undefined ? {} : { input: input.name }),
    keys: times.map(keyAt),
    ...(props.position === undefined ? {} : { position: props.position }),
    ...(props.wristAngles === undefined ? {} : { wristAngles: props.wristAngles }),
    command: props.command,
    ...(context.work === undefined ? {} : { work: context.work }),
  });
  const observation: IReachObservation | undefined = props.observation;
  if (observation === undefined)
    return { track, inputs: input === undefined ? [] : [input] };
  const observed: IAutoMovieMotionHumanPreparedInput = {
    name: props.side === "left" ? "reach.left.observed" : "reach.right.observed",
    target: observation.target,
  };
  return {
    track: {
      ...track,
      input: observed.name,
      inputFollow: {
        reference: observation.reference,
        weight: prepareHumanCurve({
          type: "scalar",
          keys: [
            { type: "stop", time: trajectory.start, value: 0 },
            { type: "stop", time: trajectory.ready, value: 1 },
            ...(trajectory.relax > trajectory.ready
              ? [{ type: "stop" as const, time: trajectory.relax, value: 1 }]
              : []),
            ...(trajectory.end === undefined
              ? []
              : [{ type: "stop" as const, time: trajectory.end, value: 0 }]),
          ],
        }),
      },
    },
    inputs: [observed],
  };
}

/*
 * A shared moving material site may carry an authored trajectory. Restrict
 * this to a rigid prop with its own motion, which takes precedence over
 * custody, and one site throughout. A frozen goal or a released wrist left
 * in the world cannot share this live frame. Like MoveIt
 * `AttachedBody::computeTransform`, the live transform carries the local pose.
 */
function movingReachSite(
  context: IAutoMovieMotionHumanActionContext,
  props: Pick<IAutoMovieMotionHumanReach.IArm<string>, "stages" | "phases" | "back">,
): IAutoMovieMotionFrameTargetSite | undefined {
  const last: IAutoMovieMotionHumanReach.IStage<string> | undefined =
    props.stages.at(-1);
  if (
    last?.type !== "goal" ||
    (props.back === undefined &&
      last.end !== undefined &&
      props.phases.time(last.end) < props.phases.end)
  )
    return undefined;
  let site: IAutoMovieMotionFrameTargetSite | undefined;
  for (const stage of props.stages) {
    if (stage.type !== "goal" || stage.goal.track === "frozen") return undefined;
    let target: IAutoMovieMotionFrameTarget = stage.goal.target;
    while (target.type === "offset") target = target.of;
    if (
      target.type !== "site" ||
      target.entity === undefined ||
      target.entity === context.subject ||
      (site !== undefined &&
        (site.entity !== target.entity || site.site !== target.site))
    )
      return undefined;
    site = target;
  }
  try {
    const { prop }: IAutoMovieMotionHumanPropReader = context.prop(
      site!.entity!,
    );
    return prop.motion !== undefined &&
      prop.point === undefined &&
      prop.poseAt === undefined &&
      prop.soft === undefined
      ? site
      : undefined;
  } catch {
    return undefined;
  }
}

/*
 * A world key held in a live input's frame read at its second: its point and
 * bend placed in the frame, its turn composed after the frame's inverse.
 */
function prepareRidden(
  context: IAutoMovieMotionHumanActionContext,
  input: IAutoMovieMotionHumanPreparedInput,
): {
  frame: (posture: IAutoMovieMotionHumanPosture, t: number) => IAutoMovieRigidTransform;
  local: (goal: IHumanLimbKey["goal"], frame: IAutoMovieRigidTransform) => IHumanLimbKey["goal"];
} {
  function local(
    goal: IHumanLimbKey["goal"],
    frame: IAutoMovieRigidTransform,
  ): IHumanLimbKey["goal"] {
    const local: (world: IAutoMovieVector3) => IAutoMovieVector3 =
      AutoMovieEngineRigidTransform.prepareLocalPoint(frame);
    return {
      ...goal,
      point: local(goal.point),
      bend: local(goal.bend),
      rotation: AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.inverse(frame.rotation),
        goal.rotation,
      ),
    };
  }
  if (input.target.type === "site") {
    const at: (t: number) => IAutoMovieRigidTransform =
      prepareHumanFrame(context, input.target)().at;
    return { frame: (_posture, time) => at(time), local };
  }
  const prepared: ReturnType<typeof prepareHumanFrame> =
    prepareHumanFrame(context, input.target);
  return { frame: (posture, time) => prepared(() => posture).at(time), local };
}

/*
 * A hand shape's finger joints over a reach: weighed in from the trajectory's
 * start to its arrival as a minimum-jerk ramp between two stops, then held to
 * the end, a returning arm keeping it.
 */
function shaped(
  side: AutoMovieHumanSide,
  shape: IAutoMovieMotionHumanHand.Shape,
  trajectory: ITrajectory,
  end: number,
): IAutoMovieMotionHumanPreparedTrack[] {
  const weight: AutoMovieEngineMotionKeyCurve.IKey[] =
    trajectory.ready > trajectory.start
      ? [
          { type: "stop", time: trajectory.start, value: 0 },
          { type: "stop", time: trajectory.ready, value: 1 },
        ]
      : [{ type: "stop", time: trajectory.start, value: 1 }];
  return Object.entries(HumanHandShape(side, shape)).map(
    ([bone, angles]): IAutoMovieMotionHumanPreparedTrack =>
      prepareHumanJointTrack({
        start: trajectory.start,
        end: trajectory.end ?? end,
        weight,
        bone: bone as AutoMovieHumanoidBone,
        angles: [
          {
            type: "stop",
            time: trajectory.ready,
            value: { x: angles![0], y: angles![1], z: angles![2] },
          },
        ],
        blend: "replace",
      }),
  );
}

/*
 * A strike's contact speed: the stated speed, or the released prop's launch
 * speed at the contact.
 */
function prepareStrikeSpeed(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanReach.IStrike<string>,
): (t: number) => number {
  const drive: IAutoMovieMotionHumanReach.IDrive = props.drive;
  if (drive.type === "release") {
    const prop: IAutoMovieMotionHumanPropReader = context.prop(drive.prop);
    return (t: number): number => {
      const launch: IAutoMovieMotionPropLaunch | undefined = prop.launchAt?.(t);
      if (launch === undefined)
        throw new AutoMovieMotionHumanRefusal({
          kind: "affordance",
          axis: "drive",
          value: drive.prop,
          reason: `${drive.prop} is not launched at the contact (${t} s), so it gives no speed`,
          fix: "launch the prop at the strike's contact instant, or state the speed",
        });
      return AutoMovieEngineVector3.length(launch.velocity);
    };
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
  const { speed } = drive;
  return (): number => speed;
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
  degree: 5 | 6;
  along(fromContact: number): number;
}

interface IStrikePosition {
  windup: number;
  time: number;
  through: number;
  direction: IAutoMovieVector3;
  profile: IStrikeProfile;
}

/*
 * Keep the drive's polynomial through contact. Add a rest-to-rest unit for
 * the difference between the prescribed travel and each pair of wrist keys,
 * as Henis and Flash (1991) superpose point-to-point movements. Such offsets
 * include a target or attitude that changes between the keys. The unit has
 * zero endpoint velocity, preserving the drive's tangent at each join.
 * Each local power basis is written once, as in SciPy's PPoly.
 */
function prepareStrikePosition(
  keys: readonly IHumanLimbKey[],
  { windup, time, through, direction, profile }: IStrikePosition,
): IAutoMovieMotionHumanPreparedCurve {
  const degree: 5 | 6 = profile.degree;
  const { share }: ReturnType<typeof AutoMovieEngineMotionSampling.prepareMinimumJerk> =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const ease: number[] = polynomialThroughReads(
    Array.from({ length: 6 }, (_: unknown, i: number): number => share(i / 5)),
    1,
  );
  const coefficients: number[] = [];
  for (let i: number = 0; i < keys.length - 1; ++i) {
    const first: IHumanLimbKey = keys[i]!;
    const last: IHumanLimbKey = keys[i + 1]!;
    const span: number = last.time - first.time;
    const scales: readonly number[] = Array.from(
      { length: degree + 1 },
      (_: unknown, power: number): number => Math.pow(span, power),
    );
    const start: number = first.time - time;
    const runs: boolean =
      first.time === windup || (first.time === time && last.time === through);
    const initial: number = runs ? profile.along(start) : 0;
    const travel: number = runs ? profile.along(last.time - time) - initial : 0;
    const drive: readonly number[] = runs
      ? polynomialThroughReads(
          Array.from({ length: degree + 1 }, (_: unknown, j: number): number =>
            j === 0
              ? 0
              : j === degree
                ? travel
                : profile.along(start + (span * j) / degree) - initial,
          ),
          1,
        )
      : [];
    const from: IAutoMovieVector3 = first.goal.point;
    const to: IAutoMovieVector3 = last.goal.point;
    for (const axis of ["x", "y", "z"] as const) {
      const remainder: number = to[axis] - from[axis] - direction[axis] * travel;
      coefficients.push(from[axis]);
      for (let p: number = 1; p <= degree; ++p)
        coefficients.push(
          ((drive[p] ?? 0) * direction[axis] + (ease[p] ?? 0) * remainder) / scales[p]!,
        );
    }
  }
  return {
    times: keys.map(({ time }: IHumanLimbKey): number => time),
    width: 3,
    degree,
    coefficients,
  };
}

/*
 * A strike whose speed peaks at the contact: a minimum-jerk speed rise from
 * rest over `rise` seconds, which covers half the speed times the rise, and the
 * same fall to rest over the follow-through.
 */
function peaked(speed: number, rise: number, follow: number): IStrikeProfile {
  const fall: number = (2 * follow) / speed;
  const back: number = -(speed * rise) / 2;
  const risingLength: number = speed * rise;
  const fallingLength: number = speed * fall;
  return {
    before: rise,
    after: fall,
    degree: 6,
    along: (t: number): number => {
      if (t <= -rise) return back;
      if (t <= 0) return back + risingLength * risen((t + rise) / rise);
      if (t <= fall) return fallingLength * (t / fall - risen(t / fall));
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
  const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const covered: number = share(contact);
  const length: number = follow / (1 - covered);
  const duration: number = (1.875 * length * impact) / speed;
  return {
    before: contact * duration,
    after: (1 - contact) * duration,
    degree: 5,
    along: (t: number): number =>
      length * (share(contact + t / duration) - covered),
  };
}

/*
 * A traced path's distinct points at both sizes a pass can be drawn at, each
 * as a goal on the path's frame: the goals the act's lean keeps within reach.
 */
function pointsOf(trace: ITraced): IAutoMovieMotionHumanEffectorGoal[] {
  const out: IAutoMovieMotionHumanEffectorGoal[] = [];
  trace.points.forEach((point: IAutoMovieVector3, index: number): void => {
    if (
      trace.points
        .slice(0, index)
        .some(
          (earlier: IAutoMovieVector3): boolean =>
            earlier.x === point.x && earlier.y === point.y && earlier.z === point.z,
        )
    )
      return;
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
  });
  return out;
}

/* A measurement and the defaults it read. */
interface IMeasuredPoint {
  measured: IAutoMovieMotionHumanReach.IMeasured;
  uses: readonly IAutoMovieMotionHumanDefault.IUse[];
}

interface IMeasuredReach extends IMeasuredPoint {
  frame: IAutoMovieRigidTransform;
}

/*
 * `AutoMovieMotionHumanReach.prepareMeasure` with its defaults' uses, on the
 * entry posture, by the target and then the second.
 */
function prepareMeasured(
  context: IAutoMovieMotionHumanActionContext,
  props: IMeasuring,
): (target: IAutoMovieMotionFrameTarget) => (t: number) => IMeasuredReach {
  const measure = prepareMeasuredPoint(context, props);
  return (target) => {
    const frameAt = prepareHumanFrame(context, target)().at;
    return (t) => {
      const frame = frameAt(t);
      return { frame, ...measure(frame.position) };
    };
  };
}

/* The measurement that both declared targets and sampled points use. */
function prepareMeasuredPoint(
  context: IAutoMovieMotionHumanActionContext,
  props: IMeasuring,
): (point: IAutoMovieVector3) => IMeasuredPoint {
  const arm: boolean = props.limb === "leftArm" || props.limb === "rightArm";
  const { limb } = props;
  const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
  const check: ReturnType<typeof prepareCheckHumanReach> =
    prepareCheckHumanReach(body, limb);
  const tip: ReturnType<typeof prepareHumanTrunkPoseTip> =
    prepareHumanTrunkPoseTip(body);
  const posture: IAutoMovieMotionHumanPosture = context.entry.posture;
  const stood: IAutoMovieVector3 = effectorAtEntry(context, props);
  const read: IAutoMovieMotionHumanDefault.IUse[] = [];
  const reach: number = admittedReach(context, props, read, stood);
  const shoulder: IAutoMovieVector3 = check(posture, stood).root;
  const leaned: IAutoMovieMotionHumanDefault.IValued | undefined = arm
    ? AutoMovieMotionHumanDefaults.value(context, { key: "reach.lean" })
    : undefined;
  const uses: readonly IAutoMovieMotionHumanDefault.IUse[] =
    leaned === undefined ? read : [...read, leaned.use];
  return (point: IAutoMovieVector3): IMeasuredPoint => {
    const distance: number = AutoMovieEngineVector3.distance(shoulder, point);
    const slack: number = reach - distance;
    const travel: number = AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(point, stood),
    );
    if (slack >= 0 || leaned === undefined)
      return {
        measured: {
          distance,
          reach,
          slack,
          lean: 0,
          step: slack >= 0 ? 0 : -slack,
          travel,
        },
        uses: read,
      };
    const limit: number = numeric(leaned);
    function short(pitch: number): number {
      return check(tip(posture, pitch, 0), point).distance - reach;
    }
    const left: number = short(limit);
    if (left > 0)
      return {
        measured: { distance, reach, slack, lean: limit, step: left, travel },
        uses,
      };
    let low: number = 0;
    let high: number = limit;
    while (high - low > 0.01) {
      const middle: number = (low + high) / 2;
      if (short(middle) <= 0) high = middle;
      else low = middle;
    }
    return {
      measured: { distance, reach, slack, lean: high, step: 0, travel },
      uses,
    };
  };
}

/* What a measurement is prepared for, before its target and second. */
type IMeasuring = Omit<
  IAutoMovieMotionHumanReach.IMeasure,
  "target" | "time"
>;

/* The limb's reach within its margin, through the selected effector. */
function admittedReach(
  context: IAutoMovieMotionHumanActionContext,
  props: IMeasuring,
  uses: IAutoMovieMotionHumanDefault.IUse[],
  stood?: IAutoMovieVector3,
): number {
  const { upperArm, forearm, thigh, shank }: IAutoMovieMotionHumanActionContext["body"]["measure"] =
    context.body.measure;
  const arm: boolean = props.limb === "leftArm" || props.limb === "rightArm";
  const upper: number = arm ? upperArm : thigh;
  const lower: number = arm ? forearm : shank;
  const share: number | undefined = distalShare(props.effector);
  if (share === 0) return upper;
  const bent: IAutoMovieMotionHumanDefault.IValued | undefined =
    props.margin === undefined
      ? AutoMovieMotionHumanDefaults.value(context, { key: "reach.margin" })
      : undefined;
  if (bent !== undefined) uses.push(bent.use);
  const margin: IAutoMovieMotionGoal.IMargin = props.margin ?? {
    type: "bend",
    least: numeric(bent!),
  };
  return share === undefined
    ? marginReach(margin, upper, lower) + effectorExtent(context, props, stood)
    : marginReach(margin, upper, share * lower);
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
  props: IMeasuring,
  stood?: IAutoMovieVector3,
): number {
  const arm: boolean = props.limb === "leftArm" || props.limb === "rightArm";
  const effector: IAutoMovieMotionHumanEffector | undefined = props.effector;
  if (arm && (effector?.type === "held" || effector?.type === "worn"))
    return AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(
        stood ?? effectorAtEntry(context, props),
        handAtEntry(context, props.side).position,
      ),
    );
  if (arm)
    return AutoMovieEngineVector3.length(
      HumanHand.prepareOffset(
        context.body,
        props.side,
        effector?.type === "hand" ? (effector.surface ?? "palm") : "palm",
        "relaxed",
      )().point,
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
  props: IMeasuring,
): IAutoMovieVector3 {
  const arm: boolean = props.limb === "leftArm" || props.limb === "rightArm";
  const left: boolean = props.side === "left";
  const effector: IAutoMovieMotionHumanEffector | undefined = props.effector;
  const share: number | undefined = distalShare(effector);
  if (share !== undefined)
    return prepareHumanFrame(context, {
      type: "segment",
      link: middleBone(arm, left),
      share,
    })().at(0).position;
  if (arm && (effector?.type === "held" || effector?.type === "worn"))
    return prepareHumanFrame(
      context,
      effector.site === undefined
        ? { type: "root", entity: effector.prop }
        : { type: "site", entity: effector.prop, site: effector.site },
    )().at(0).position;
  if (arm) {
    const surface: IAutoMovieMotionHumanHand.Surface =
      effector?.type === "hand" ? (effector.surface ?? "palm") : "palm";
    const hand: IAutoMovieRigidTransform = handAtEntry(context, props.side);
    return AutoMovieEngineVector3.add(
      hand.position,
      AutoMovieEngineQuaternion.rotateVector(
        hand.rotation,
        HumanHand.prepareOffset(
          context.body,
          props.side,
          surface,
          "relaxed",
        )().point,
      ),
    );
  }
  const point: NonNullable<IAutoMovieMotionHumanEffectorFoot["point"]> =
    effector?.type === "foot" ? (effector.point ?? "sole") : "sole";
  const foot: IAutoMovieMotionHumanEntryState.IFoot = left
    ? context.entry.feet.left
    : context.entry.feet.right;
  return AutoMovieEngineVector3.add(
    foot.ankle,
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
  const name: AutoMovieHumanoidBone = endBone(true, side === "left");
  const bone: IAutoMovieResolvedBone = preparePoseBones(context.body, [name])(
    context.entry.pose,
  )[AutoMovieEngineBoneIndex[name]]!;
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
 * A default's number; 0 for one that is no number.
 */
function numeric(valued: IAutoMovieMotionHumanDefault.IValued): number {
  return typeof valued.value === "number" ? valued.value : 0;
}

/*
 * The rise on the toes: its angle and the instants it starts, peaks and ends.
 */
interface IRisen {
  angle: number;
  from: string;
  peak: string;
  until: string;
}

/*
 * The step: the root it reaches and the instants it starts and ends.
 */
interface IStepped {
  root: IAutoMovieRigidTransform;
  from: string;
  to: string;
}
