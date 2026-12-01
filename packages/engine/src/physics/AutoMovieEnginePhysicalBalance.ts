import {
  type IAutoMoviePhysicalBalance,
  type IAutoMoviePhysicalBalanceBracing,
  type IAutoMoviePhysicalBalanceExhaustion,
  type IAutoMoviePhysicalBalanceReference,
  type IAutoMoviePlanPhysicalBalanceTargets,
  type IAutoMoviePlanPhysicalSupportTargets,
  type IAutoMovieAdvancePhysicalBalance,
  type IAutoMovieCollectPhysicalSupports,
  type IAutoMovieContactReceipt,
  type IAutoMoviePhysicalProfile,
  type IAutoMoviePhysicalRecoveryPolicy,
  type IAutoMoviePhysicalRecoveryState,
  type IAutoMoviePhysicalSupportPatch,
  type IAutoMovieRigidTransform,
  type IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import type { AutoMovieEnginePhysicalIcpPlannerTools } from "./AutoMovieEnginePhysicalIcpPlannerTools";
import type { AutoMovieEnginePhysicalBalanceTypes } from "./AutoMovieEnginePhysicalBalanceTypes";
import type { AutoMovieEngineXpbdBody } from "./AutoMovieEngineXpbdBody";
import { type AutoMovieEngineXpbdWorld } from "./AutoMovieEngineXpbdWorld";
import type { IAutoMovieEnginePhysicalBalanceTrace } from "./IAutoMovieEnginePhysicalBalanceTrace";
import {
  physicalBalanceAssessment,
} from "./internal/physicalBalanceAssessment";
import { physicalAuthoredCapture } from "./internal/physicalAuthoredCapture";
import { AutoMovieEnginePhysicalSupportCollector } from "./AutoMovieEnginePhysicalSupportCollector";
import { AutoMovieEnginePhysicalSupportSole } from "./AutoMovieEnginePhysicalSupportSole";
import { physicalBalanceStanceImplementation } from "./internal/physicalBalanceStance";
import { physicalBalancePlanImplementation } from "./internal/physicalBalancePlan";
import { physicalBalanceSwingImplementation } from "./internal/physicalBalanceSwing";
import { AutoMovieEnginePhysics } from "./AutoMovieEnginePhysics";
import { physicalBalanceSettleImplementation } from "./internal/physicalBalanceSettle";

import type { IAutoMovieStepPlanner } from "@automovie/interface";

import { AutoMovieEnginePhysicalStanceSeat } from "./AutoMovieEnginePhysicalStanceSeat";
import { AutoMovieEnginePhysicalStanceSupport } from "./AutoMovieEnginePhysicalStanceSupport";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { physicalBalancePair } from "./internal/physicalBalancePair";
import { physicalBalanceCandidate } from "./internal/physicalBalanceCandidate";

import type { IAutoMoviePhysicalTargetInterval } from "@automovie/interface";

import { AutoMovieEnginePhysicalTargetInterval } from "./AutoMovieEnginePhysicalTargetInterval";

import type { IAutoMovieSamplePhysicalTarget } from "@automovie/interface";
import type { IAutoMoviePhysicalSegment } from "@automovie/interface";

import { samplePhysicalTarget } from "./internal/samplePhysicalTarget";

import type { IAutoMovieFootfallPattern } from "@automovie/interface";
import type { IAutoMoviePlanPhysicalFloorSupportTargets } from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { physicalSupportFootprint } from "./internal/physicalSupportFootprint";

import type { IAutoMoviePhysicalShape } from "@automovie/interface";

import { AutoMovieEnginePhysicalStanceBalance } from "./AutoMovieEnginePhysicalStanceBalance";
import { AutoMovieEnginePhysicalSwingReference } from "./AutoMovieEnginePhysicalSwingReference";
import { AutoMovieEnginePhysicalTracking } from "./AutoMovieEnginePhysicalTracking";
import { AutoMovieEnginePhysicalPlanarPolygon } from "./AutoMovieEnginePhysicalPlanarPolygon";
import { AutoMovieEngineMatrix2 } from "../math/AutoMovieEngineMatrix2";
import { AutoMovieEnginePhysicalDisturbanceResponse } from "./AutoMovieEnginePhysicalDisturbanceResponse";
import { AutoMovieEnginePhysicalDisturbanceFollow } from "./AutoMovieEnginePhysicalDisturbanceFollow";
import { AutoMovieEnginePhysicalDisturbanceBranches } from "./AutoMovieEnginePhysicalDisturbanceBranches";
import { AutoMovieEnginePhysicalDisturbanceForm } from "./AutoMovieEnginePhysicalDisturbanceForm";
import { physicalSegmentIndex } from "./internal/physicalSegmentIndex";

/**
 * Linear-inverted-pendulum capture-point balance over an arbitrary support
 * polygon (Pratt et al., 2006). It predicts horizontal recovery only; solved
 * contacts and the subsequent simulation decide whether a step actually lands.
 * Every body's plan assesses with it on the hull of its planted contacts
 * (`AutoMovieEnginePhysicalBalance.plan`), whatever their number.
 */
export namespace AutoMovieEnginePhysicalBalance {
  /**
   * The peak acceleration of a minimum-jerk transfer of unit distance in unit
   * time: 10 sqrt(3) / 3 (Flash and Hogan 1985). A swing over d in T peaks at
   * MINIMUM_JERK d / T^2.
   */
  export const MINIMUM_JERK: number = physicalBalanceAssessment.MINIMUM_JERK;

  /**
   * The peak vertical acceleration of a swing's clearance h 16 (p (1 - p))^2 of
   * unit height in unit time, at lift-off and touchdown
   * (`samplePhysicalRecoveryGoal`): a clearance h in T peaks at CLEARANCE h /
   * T^2.
   */
  export const CLEARANCE: number = physicalBalanceAssessment.CLEARANCE;

  /** The shortest swing, seconds (Khadiv et al. 2017, Section V). */
  export const MINIMUM_SWING: number = physicalBalanceAssessment.MINIMUM_SWING;

  /**
   * The balance controller's plan phase
   * (`AutoMovieEnginePhysicalBalance.advance`), one for every body whatever its
   * contacts: the pendulum's rate, the plan's capture point and the assessment
   * the settle phase reads. A step out of a fall is the prepared disturbance
   * response's (`preparePhysicalDisturbanceSpan`), never this phase's.
   *
   * - The pendulum's rate is IHMC's omega0, sqrt(g / z0), z0 the authored centre
   *   of mass's height over the floor at the controller's first update, held
   *   for the run as IHMC holds it from its nominal height (201903
   *   `HighLevelHumanoidControllerToolbox` l.155, l.204;
   *   `WalkingControllerParameters.getOmega0` l.45-51), the authored motion
   *   being this engine's nominal.
   * - The plan's capture point is the authored motion's
   *   (`physicalAuthoredCapture`), the authored motion playing the planner's
   *   role, which the root's capture-point controller tracks
   *   (`AutoMovieEnginePhysicalBipedPressure`).
   * - The assessment is the capture point against the planted contacts' hull
   *   (`AutoMovieEnginePhysicalSupportSpanContacts.hull`).
   *
   * @param input The recovery's state after the ramp phase, the body's
   *   readings, the stance read from that state and the trace to record into,
   *   if any.
   * @returns The state after the plan, a new one; no held goals; and the
   *   assessment the settle phase reads. The input is never written.
   */
  export function plan(input: IPlanInput): IPlanResult {
    return physicalBalancePlanImplementation(input);
  }

  /**
   * The pendulum's rate, IHMC's omega0: sqrt(g / z0), z0 the authored centre of
   * mass's height over the floor (`physicalAuthoredCapture.center`).
   *
   * @param sense The body's readings.
   * @param state The recovery's state.
   * @returns The rate, per second.
   */
  export function planOmega(
    sense: AutoMovieEnginePhysicalBalance.IPlanSense,
    state: Readonly<IAutoMoviePhysicalRecoveryState>,
  ): number {
    /*
     * The pendulum's rate, IHMC's omega0: sqrt(g / z0), z0 the authored centre of
     * mass's height over the floor (`physicalAuthoredCapture.center`).
     * Parameter sense: The body's readings.
     * Parameter state: The recovery's state.
     * Returns: The rate, per second.
     */
    return Math.sqrt(
      sense.gravity /
        Math.max(
          1e-6,
          physicalAuthoredCapture.center(sense, state).y - sense.floor,
        ),
    );
  }

  /**
   * The balance controller's settle phase
   * (`AutoMovieEnginePhysicalBalance.advance`): the endpoint goals of the limbs
   * no step holds, and the root's tracking strength.
   *
   * A landed foot is held by the floor and its leg's joints alone: no endpoint
   * servo pulls it toward its goal outside the support solve, which already
   * holds it (Feng et al. 2013, Section III-D: no orientation tracking on a
   * loaded foot); its goal is its landed place. Once a landing has moved the
   * root, every other limb's goal is its authored endpoint moved by its own
   * offset. The root's tracking is withdrawn once unrecoverable support loss
   * has lasted its policy's duration (`physicalBalanceExhaustion`), or set by
   * the bracing policy where one is declared (`physicalBalanceBracing`).
   *
   * @param input The recovery's state after the swing phase, the body's
   *   readings, the goals the plan and swing phases set and the stance's
   *   assessment.
   * @returns The state with its loss timer advanced, a new one; every goal,
   *   those given first; and the root's strength and bracing shift. The input
   *   is never written.
   */
  export function settle(input: ISettleInput): ISettleResult {
    return physicalBalanceSettleImplementation(input);
  }

  /**
   * The stance the balance controller decides and swings from this substep
   * (`AutoMovieEnginePhysicalBalance.advance`), read once the steps that lift
   * have lifted and shared by the plan and swing phases: the supports planted,
   * the pendulum's floor and rate, the capture point's shift for the body's
   * rotation, a landed foot's ramping share, the trunk's tilt and whether it
   * asks for a step, the stance feet's heading, the step's timing, and the
   * assessment the step choices ask of
   * `AutoMovieEnginePhysicalBalance.assess`.
   *
   * Support is what the controller has planted, not what touches this step:
   * every planted limb, a limb asked to step among them until it lifts, bounds
   * where the centre of pressure can return by its own outline, whether or not
   * a tipping body has lifted it for a moment, so the classification does not
   * flicker with momentary contact.
   *
   * @param input The recovery's state after the lift phase and the body's
   *   readings.
   * @returns The stance; nothing is written.
   */
  export function stance(input: IStanceInput): IStance {
    return physicalBalanceStanceImplementation(input);
  }

  /**
   * The balance controller's swing phase
   * (`AutoMovieEnginePhysicalBalance.advance`): each lifted limb's path sampled
   * and its drive's feed-forward asked for. The landing is placed by the
   * prepared span (`preparePhysicalDisturbanceSpan`).
   *
   * A biped's recovery swing's clearance is lowered to what the stance can
   * carry at its peak in the swing's time
   * (`AutoMovieEnginePhysicalStanceSwing.clearance`); a quadruped's step
   * carries its own ground clearance (IHMC 201903 `QuadrupedSwingState` l.357),
   * which the path rises by. Either is the sole's: a foot pitched so its lowest
   * point hangs further below its endpoint than when planted flat has the
   * endpoint raised by the difference (Pratt et al., M2V2, Section VII-D1). The
   * joints track the path with their own servos, within their caps; the drive
   * adds only the path's feed-forward through J^T
   * (`AutoMovieEnginePhysicalStanceSwing.swingForce`).
   *
   * The path is this phase's own, a known non-port: IHMC 201903 swings a biped
   * by an optimized two-waypoint trajectory (`TwoWaypointSwingGenerator`) and a
   * quadruped by a blended two-waypoint one (`QuadrupedSwingState`), each
   * tracked by a whole-body task in space, which this engine does not have.
   *
   * @param input The recovery's state after the plan phase, the body's readings
   *   and the trace to record into, if any.
   * @returns The state, the input itself; each lifted limb's endpoint goal; the
   *   drives to apply, in the swings' order; and the path the joints' reference
   *   fits (`trackPhysicalBalanceTargets`), the first swing's and a second's as
   *   `pair`. The input is never written.
   */
  export function swingPhase(input: ISwingInput): ISwingResult {
    return physicalBalanceSwingImplementation(input);
  }

  /**
   * Advance one body's generic recovery controller from actual floor manifolds.
   * Root tracking is withdrawn on unrecoverable support loss. Recovery requests
   * use the shared support-swing interpolator and bounded endpoint motors;
   * their completed placements remain offsets on subsequent authored goals, so
   * the planner and physical support do not snap apart at landing.
   *
   * The controller is a machine of phases, each a function from the state and
   * the body's readings (`physicalBalanceSense`) to the next state and its
   * commands, none writing its input, run in this order: authored handoff
   * (`AutoMovieEnginePhysicalBalance.handoff`), the stance feet's seating
   * (`AutoMovieEnginePhysicalBalance.ramp`), the stance
   * (`AutoMovieEnginePhysicalBalance.stance`), the plan
   * (`AutoMovieEnginePhysicalBalance.plan`), the swing
   * (`AutoMovieEnginePhysicalBalance.swingPhase`) and settling
   * (`AutoMovieEnginePhysicalBalance.settle`). The swing's drives are applied
   * here, and the caller's state becomes the last phase's.
   *
   * One machine serves every body whatever its contacts: the plan balances on
   * the planted contacts' hull, and a step out of a fall is the disturbance's
   * prepared response (`preparePhysicalDisturbanceSpan`), its inputs recorded
   * here on the substep after a stated push.
   */
  export function advance(
    input: AutoMovieEnginePhysicalBalance.IAdvanceInput,
  ): IAutoMovieAdvancePhysicalBalance.IResult {
    /*
     * Advance one body's generic recovery controller from actual floor manifolds.
     * Root tracking is withdrawn on unrecoverable support loss. Recovery requests
     * use the shared support-swing interpolator and bounded endpoint motors; their
     * completed placements remain offsets on subsequent authored goals, so the
     * planner and physical support do not snap apart at landing.
     *
     * The controller is a machine of phases, each a function from the state and the
     * body's readings (`physicalBalanceSense`) to the next state and its commands,
     * none writing its input, run in this order: authored handoff
     * (`physicalBalanceHandoff`), the stance feet's seating
     * (`physicalBalanceRamp`), the stance (`physicalBalanceStance`), the plan
     * (`physicalBalancePlan`), the swing (`physicalBalanceSwing`) and settling
     * (`physicalBalanceSettle`). The swing's drives are applied here, and the
     * caller's state becomes the last phase's.
     *
     * One machine serves every body whatever its contacts: the plan balances on the
     * planted contacts' hull, and a step out of a fall is the disturbance's
     * prepared response (`preparePhysicalDisturbanceSpan`), its inputs recorded
     * here on the substep after a stated push.
     */
    const supports: readonly IAutoMovieCollectPhysicalSupports.ISupport[] =
      input.supports ??
      AutoMovieEnginePhysicalSupportCollector.collect({
        ...input,
        pattern: input.policy.pattern,
      });
    const sense: AutoMovieEnginePhysicalBalanceTypes.ISense =
      AutoMovieEnginePhysicalBalance.sense({
        profile: input.profile,
        segments: input.segments,
        policy: input.policy,
        targets: input.targets,
        ...(input.velocities ? { velocities: input.velocities } : {}),
        ...(input.unavailable ? { unavailable: input.unavailable } : {}),
        seconds: input.seconds,
        dt: input.dt,
        gravity: input.gravity,
        floor: input.floor,
        supports,
        ...(input.command ? { command: input.command } : {}),
      });
    const trace: IAdvancePhysicalBalanceTrace = input.trace
      ? { trace: input.trace }
      : {};
    const handoff: IAutoMoviePhysicalRecoveryState = AutoMovieEnginePhysicalBalance.handoff({
      state: input.state,
      ...(input.unavailable ? { unavailable: input.unavailable } : {}),
      seconds: input.seconds,
      ...trace,
    });

    // A stated disturbance's first push: the body's response prepared once from
    // the state just after it, its inputs recorded for a resume
    // (`preparePhysicalDisturbanceSpan`); the caller plays it.
    const handed: IAutoMoviePhysicalRecoveryState = input.disturbance
      ? { ...handoff, span: disturbance(handoff, sense, input.disturbance) }
      : handoff;

    const seated: IAutoMoviePhysicalRecoveryState = AutoMovieEnginePhysicalBalance.ramp({
      state: handed,
      sense,
    });
    const stance: AutoMovieEnginePhysicalBalance.IStance =
      physicalBalanceStanceImplementation({
        state: seated,
        sense,
      });
    const plan: AutoMovieEnginePhysicalBalance.IPlanResult =
      physicalBalancePlanImplementation({
        state: seated,
        sense,
        stance,
        ...trace,
      });
    const swing: AutoMovieEnginePhysicalBalance.ISwingResult =
      physicalBalanceSwingImplementation({
        state: plan.state,
        sense,
        ...trace,
      });

    // Keep recovery forces on the declared actuator path, including internal
    // actuation.
    for (const drive of swing.drives)
      if (input.actuation)
        AutoMovieEnginePhysics.accumulatePhysicalMotorTorques({
          profile: input.profile,
          segments: input.segments,
          chain: sense.limb(drive.bone).chain,
          carrier: drive.bone,
          point: drive.point,
          force: drive.force,
          torque: { x: 0, y: 0, z: 0 },
          reverse: false,
          torques: input.actuation,
        });
      else
        input.segments[physicalSegmentIndex(input.profile, drive.bone)]!.addForceAtPoint(drive.force, drive.point);
    const settled: AutoMovieEnginePhysicalBalance.ISettleResult =
      physicalBalanceSettleImplementation({
        state: swing.state,
        sense,
        goals: { ...plan.goals, ...swing.goals },
        assessment: plan.assessment,
      });
    adopt(input.state, settled.state);
    return {
      rootStrength: settled.rootStrength,
      ...(settled.rootShift ? { rootShift: settled.rootShift } : {}),
      state: input.state,
      goals: settled.goals,
      ...(swing.path ? { swing: swing.path } : {}),
    };
  }

  /**
   * The balance controller's handoff phase
   * (`AutoMovieEnginePhysicalBalance.advance`): authored motion taking
   * endpoints back. A step under way on an endpoint the authored motion now
   * owns cancels every step under way, counted neither as a landing nor as a
   * fall; an endpoint's retained landing offset is handed back to the authored
   * motion and the handoff recorded.
   *
   * @param input The recovery's state, the endpoints authored motion owns this
   *   substep, the present local seconds and the trace to record into, if any.
   * @returns The state after the handoff, a new one, or the input itself when
   *   nothing is handed back; the input is never written.
   */
  export function handoff(
    input: AutoMovieEnginePhysicalBalance.IHandoffInput,
  ): IAutoMoviePhysicalRecoveryState {
    /*
     * The balance controller's handoff phase (`advancePhysicalBalance`): authored
     * motion taking endpoints back. A step under way on an endpoint the authored
     * motion now owns cancels every step under way, counted neither as a landing
     * nor as a fall; an endpoint's retained landing offset is handed back to the
     * authored motion and the handoff recorded.
     * Parameter input: The recovery's state, the endpoints authored motion owns this
     * substep, the present local seconds and the trace to record into, if any.
     * Returns: The state after the handoff, a new one, or the input itself when
     * nothing is handed back; the input is never written.
     */
    let state: IAutoMoviePhysicalRecoveryState = input.state;
    const owned: IAutoMovieStepPlanner.IStep[] = AutoMovieEnginePhysics.physicalRecoverySwing(state);
    if (
      owned.some(
        (step: IAutoMovieStepPlanner.IStep): boolean =>
          input.unavailable?.includes(step.bone) ?? false,
      )
    ) {
      // Authored motion now owns this endpoint. A recovery request cannot keep
      // replacing an authored limb action or scheduled swing, nor count its
      // cancellation as a fall; every step under way is withdrawn.
      const next: IAutoMoviePhysicalRecoveryState = {
        ...state,
        steps: owned.reduce(
          (
            steps: IAutoMoviePhysicalRecoveryState["steps"],
            step: IAutoMovieStepPlanner.IStep,
          ): IAutoMoviePhysicalRecoveryState["steps"] =>
            AutoMovieEnginePhysics.resolvePhysicalRecoveryStep(steps, step.bone, {
              seconds: input.seconds,
              status: "cancelled",
            }),
          state.steps,
        ),
        swing: undefined,
        outsideSince: undefined,
        failedLanding: undefined,
        revision: (state.revision ?? 0) + 1,
      };
      delete next.swings;
      state = next;
      input.trace?.push({
        kind: "cancelled",
        seconds: input.seconds,
        bones: owned.map(
          (step: IAutoMovieStepPlanner.IStep): string => step.bone,
        ),
      });
    }
    for (const bone of input.unavailable ?? [])
      if (state.offsets[bone]) {
        const offsets: Record<string, IAutoMovieVector3> = { ...state.offsets };
        delete offsets[bone];
        state = {
          ...state,
          offsets,
          handoffs: [...(state.handoffs ?? []), { bone, seconds: input.seconds }],
          revision: (state.revision ?? 0) + 1,
        };
      }
    return state;
  }

  /**
   * The balance controller's landing-ramp phase
   * (`AutoMovieEnginePhysicalBalance.advance`): each stance foot's seating
   * advanced by one substep (`AutoMovieEnginePhysicalStanceSeat`), its sole's
   * seating, its low-passed measured load, which decides lift-off and
   * touchdown, and its bearing, flatness and entry shares by geometry, each
   * ramping over `AutoMovieEnginePhysicalStanceBalance.FADE`; a landed foot
   * starts full, as both of IHMC 201903's controllers seat it at touchdown, and
   * a foot seated anew otherwise ramps in from nothing here. A first stance
   * starts borne and flat. A foot's world orientation is latched where it
   * actually stands when its stance begins, at the first step or on landing,
   * its planted-foot hold (`AutoMovieEnginePhysicalStanceJointTarget`), and
   * latched again when it touches again after leaving the holds, added with
   * zero error where it stands as a landed foot is.
   *
   * The sole's spread is how far the highest of the main foot carrier's sole
   * vertices stands above the lowest, actual heights only, the toes (a jointed
   * segment of their own) left out: a flat foot's sole lies level, an edge
   * lifting raises the spread (Coros, Beaudoin and van de Panne 2010, Section
   * 3.3). The plant only names which vertices form the sole.
   *
   * @param input The recovery's state and the body's readings.
   * @returns The state with every limb not asked to step seated, a new one, or
   *   the input itself when every limb is asked to step; the input is never
   *   written.
   */
  export function ramp(
    input: AutoMovieEnginePhysicalBalance.IRampInput,
  ): IAutoMoviePhysicalRecoveryState {
    /*
     * The balance controller's landing-ramp phase (`advancePhysicalBalance`): each
     * stance foot's seating advanced by one substep (`AutoMovieEnginePhysicalStanceSeat`), its
     * sole's seating, its low-passed measured load, which decides lift-off and
     * touchdown, and its bearing, flatness and entry shares by geometry, each
     * ramping over `AutoMovieEnginePhysicalStanceBalance.FADE`; a landed foot starts full, as
     * both of IHMC 201903's controllers seat it at touchdown,
     * and a foot seated anew otherwise ramps in from nothing here. A first stance
     * starts borne and flat. A foot's world
     * orientation is latched where it actually stands when its stance begins, at
     * the first step or on landing, its planted-foot hold
     * (`AutoMovieEnginePhysicalStanceJointTarget`), and latched again when it touches again after
     * leaving the holds, added with zero error where it stands as a landed foot is
     * (design-4017-qp3, Section 3, rules 2 and 3).
     *
     * The sole's spread is how far the highest of the main foot carrier's sole
     * vertices stands above the lowest, actual heights only, the toes (a jointed
     * segment of their own) left out: a flat foot's sole lies level, an edge
     * lifting raises the spread (Coros, Beaudoin and van de Panne 2010, Section
     * 3.3). The plant only names which vertices form the sole.
     * Parameter input: The recovery's state and the body's readings.
     * Returns: The state with every limb not asked to step seated, a new one, or
     * the input itself when every limb is asked to step; the input is never
     * written.
     */
    const { state, sense } = input;
    const first: boolean = state.seating === undefined;
    let seating: IAutoMoviePhysicalRecoveryState["seating"] = state.seating;
    for (const limb of sense.limbs) {
      if (AutoMovieEnginePhysics.physicalRecoveryLimbSwing(state, limb.bone)) continue;
      const spread: number = sense.spread(limb.bone);
      const existing: AutoMovieEnginePhysicalStanceSeat.ISeat | undefined =
        seating?.[limb.bone];
      const seat: AutoMovieEnginePhysicalStanceSeat.ISeat = existing
        ? { ...existing }
        : {
            seated: first,
            since: sense.seconds,
            bearing: first ? 1 : 0,
            flat: first ? 1 : 0,
            load: first ? sense.weight / sense.limbs.length : 0,
            entry: first ? 1 : 0,
            relief: spread,
            anchor: sense.latch(limb),
          };
      if (
        AutoMovieEnginePhysicalStanceSeat.advance({
          seat,
          spread,
          load: sense.load(limb.bone),
          grounded: sense.grounded(limb),
          touching: sense.touching(limb.bone),
          weight: sense.weight,
          seconds: sense.seconds,
          dt: sense.dt,
        })
      )
        seat.anchor = sense.latch(limb);
      seating = { ...seating, [limb.bone]: seat };
    }
    return seating === state.seating ? state : { ...state, seating };
  }

  /**
   * The quickest swing over a distance with a clearance under an acceleration
   * bound, seconds: the longer of the minimum-jerk transfer's and the
   * clearance's, sqrt(max(MINIMUM_JERK d, CLEARANCE h) / a), and no shorter
   * than `MINIMUM_SWING`.
   */
  export function duration(
    distance: number,
    height: number,
    acceleration: number,
  ): number {
    return Math.max(
      physicalBalanceAssessment.MINIMUM_SWING,
      Math.sqrt(
        Math.max(physicalBalanceAssessment.MINIMUM_JERK * distance, physicalBalanceAssessment.CLEARANCE * height) / acceleration,
      ),
    );
  }

  /**
   * How far a point lies outside a convex floor polygon, metres: zero inside,
   * else its distance to the nearest edge; a polygon of fewer than three
   * vertices has no inside.
   */
  export function excess(
    polygon: readonly IAutoMovieVector3[],
    point: IAutoMovieVector3,
  ): number {
    let inside: boolean = polygon.length >= 3;
    let outside: number = Infinity;
    for (let i: number = 0; i < polygon.length; i++) {
      const a: IAutoMovieVector3 = polygon[i]!;
      const b: IAutoMovieVector3 = polygon[(i + 1) % polygon.length]!;
      const dx: number = b.x - a.x;
      const dz: number = b.z - a.z;
      const denominator: number = dx * dx + dz * dz;
      const t: number =
        denominator === 0
          ? 0
          : Math.max(
              0,
              Math.min(
                1,
                ((point.x - a.x) * dx + (point.z - a.z) * dz) / denominator,
              ),
            );
      outside = Math.min(
        outside,
        Math.hypot(point.x - a.x - dx * t, point.z - a.z - dz * t),
      );
      if (dx * (point.z - a.z) - dz * (point.x - a.x) < 0) inside = false;
    }
    return inside ? 0 : outside;
  }

  /**
   * The outline the stance holds its centre of pressure inside: the support
   * shrunk by the inset (Koolen et al., Corollary 3).
   */
  export function held(
    scope: Pick<AutoMovieEnginePhysicalBalance.IAssessment, "inset">,
    outline: IAutoMovieVector3[],
  ): IAutoMovieVector3[] {
    return scope.inset > 0
      ? AutoMovieEnginePhysicalStanceSupport.shrink(outline, scope.inset)
      : outline;
  }

  /**
   * A swing over distance d lands after the unloading ramp and the quickest
   * minimum-jerk transfer the leg's acceleration bound allows.
   */
  export function swing(
    scope: AutoMovieEnginePhysicalBalance.IAssessment,
    distance: number,
  ): number {
    return scope.timing
      ? AutoMovieEnginePhysicalBalance.duration(distance, scope.timing.height, scope.timing.acceleration)
      : (scope.input.swingSeconds ?? 0);
  }

  /**
   * The capture point diverges through the unloading ramp, the swing and the
   * landed foot's ramp-in, less what a swing under way has spent: the target is
   * where it will be once the new foot bears (Khadiv et al. 2017, Section
   * III-B; Herzog et al. 2016, Section 5.3).
   */
  export function until(
    scope: AutoMovieEnginePhysicalBalance.IAssessment,
    distance: number,
  ): number {
    return Math.max(
      0,
      (scope.timing?.ramp ?? 0) +
        AutoMovieEnginePhysicalBalance.swing(scope, distance) +
        (scope.timing?.landing ?? 0) -
        scope.spent,
    );
  }
  /**
   * Choose the recovery step once the capture point leaves the shrunken
   * support: a capturing step before one that is not, one whose remaining
   * supports already hold the commanded centre of pressure before one that must
   * first be unloaded, the one that landed last only after any other, then the
   * shortest travel, the lead along the capture point's direction and the
   * declared footfall phase; its target is where the capture point will be when
   * it can land, clamped to the reach. Young adults recover a lateral push
   * mostly by a single side step of the limb the push loaded (Mille et al.
   * 2005, Clinical Biomechanics), which the controller unloads over a short
   * ramp before lifting (`AutoMovieEnginePhysicalBalance.advance`). A
   * four-support body none of whose capturing steps can be unloaded at once
   * steps the chosen limb with its diagonal, when that pair captures (Chen et
   * al. 2022, Section 2.1, Example 1).
   */
  export function assess(
    input: IAutoMoviePhysicalBalance.IAssessInput,
  ): IAutoMoviePhysicalBalance.IResult {
    const height: number = input.center.y - input.floor;
    if (
      input.gravity <= 0 ||
      input.maximumStep <= 0 ||
      input.margin < 0 ||
      (input.inset !== undefined && input.inset < 0)
    )
      throw new Error("Invalid physical balance state or limits");
    const omega: number =
      height > 0 ? Math.sqrt(input.gravity / height) : Infinity;
    const capturePoint: IAutoMovieVector3 = {
      x: input.center.x + input.velocity.x / omega + (input.spin?.x ?? 0),
      y: input.floor,
      z: input.center.z + input.velocity.z / omega + (input.spin?.z ?? 0),
    };
    const polygon: IAutoMovieVector3[] = AutoMovieEngineMath.convexHull2D(
      input.supports.flatMap(
        (support: (typeof input.supports)[number]): IAutoMovieVector3[] =>
          support.points,
      ),
    );
    // The capture point needs a step once it leaves the outline the stance
    // holds its centre of pressure inside (Koolen et al., Corollary 3).
    const inset: number = input.inset ?? 0;
    const outside: number = AutoMovieEnginePhysicalBalance.excess(polygon, capturePoint);
    const beyond: number = AutoMovieEnginePhysicalBalance.excess(
      AutoMovieEnginePhysicalBalance.held({ inset }, polygon),
      capturePoint,
    );
    const result: IAutoMoviePhysicalBalance.IResult = {
      state: "unrecoverable",
      capturePoint,
      polygon,
      outside,
      beyond,
    };
    if (height <= 0 || polygon.length === 0) return result;
    if (beyond <= input.margin && !input.force)
      return { ...result, state: "supported" };
    const centroid: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      input.supports.reduce(
        (
          sum: IAutoMovieVector3,
          support: IAutoMoviePhysicalSupportPatch,
        ): IAutoMovieVector3 => AutoMovieEngineVector3.add(sum, support.position),
        { x: 0, y: 0, z: 0 },
      ),
      1 / input.supports.length,
    );
    const direction: IAutoMovieVector3 = {
      x: capturePoint.x - centroid.x,
      y: 0,
      z: capturePoint.z - centroid.z,
    };
    const denominator: number = direction.x ** 2 + direction.z ** 2;
    // A swing over distance d lands after the unloading ramp and the
    // quickest minimum-jerk transfer the leg's acceleration bound allows.
    const timing: IAutoMoviePhysicalBalance.IAssessInput["swing"] =
      input.swing &&
      input.swing.acceleration > 0 &&
      input.swing.ramp >= 0 &&
      input.swing.height >= 0 &&
      (input.swing.landing === undefined || input.swing.landing >= 0)
        ? input.swing
        : undefined;
    // A swing under way lands its elapsed time sooner than a fresh one.
    const scope: AutoMovieEnginePhysicalBalance.IAssessment = {
      input,
      omega,
      capturePoint,
      inset,
      result,
      centroid,
      direction,
      denominator,
      timing,
      spent: Math.max(0, timing?.elapsed ?? 0),
    }; // A pair under way is planned again as that pair.
    if (input.pair) {
      const lead: IAutoMoviePhysicalSupportPatch | undefined =
        input.supports.find(
          (support: (typeof input.supports)[number]): boolean =>
            support.bone === input.pair![0],
        );
      const partner: IAutoMoviePhysicalSupportPatch | undefined =
        input.supports.find(
          (support: (typeof input.supports)[number]): boolean =>
            support.bone === input.pair![1],
        );
      return lead && partner && lead !== partner
        ? physicalBalancePair.paired(scope, lead, partner, physicalBalancePair.pair(scope, lead, partner))
        : result;
    }
    const candidates: physicalBalanceCandidate.ICandidate[] = input.supports.flatMap(
      (support: (typeof input.supports)[number]): physicalBalanceCandidate.ICandidate[] =>
        physicalBalanceCandidate.candidate(scope, support),
    );
    candidates.sort(
      (a: (typeof candidates)[number], b: (typeof candidates)[number]): number =>
        Number(b.viable) - Number(a.viable) ||
        // Among steps none of which captures, the one that leaves the capture
        // point least past its new support at landing: viability is soft, its
        // violation minimized (Khadiv et al. 2017, Section III-B).
        (!a.viable && !b.viable ? a.violation - b.violation : 0) ||
        // Unloading ranks capturing steps only: a limb that can leave the
        // commanded centre of pressure but cannot capture is no help, as a
        // rear foot under a forward push, already unloaded but unable to
        // extend the support toward the push.
        Number(b.viable && b.unloadable) - Number(a.viable && a.unloadable) ||
        Number(a.support.bone === input.recent) -
          Number(b.support.bone === input.recent) ||
        a.distance - b.distance ||
        b.lead - a.lead ||
        a.phase - b.phase,
    );
    const best: (typeof candidates)[number] | undefined = candidates[0];
    if (
      best === undefined ||
      input.supports.length - 1 < input.pattern.minimumSupports
    )
      return result;
    // A hoisted function declaration does not see the narrowing above.
    const chosen: (typeof candidates)[number] = best;
    // A four-support body whose every capturing step still bears the
    // commanded centre of pressure steps the chosen limb with its diagonal
    // instead, when that pair captures: the limb across the supports'
    // centroid from it, so the other diagonal is left holding (Chen et al.
    // 2022, Section 2.1, Example 1; design-4017-pair). Without a commanded
    // centre of pressure no limb is known to bear it, and a biped has no
    // pair.
    if (
      timing &&
      input.pressure !== undefined &&
      input.supports.length === 4 &&
      input.supports.length - 2 >= input.pattern.minimumSupports &&
      !candidates.some(
        (candidate: (typeof candidates)[number]): boolean =>
          candidate.viable && candidate.unloadable,
      )
    ) {
      function across(other: IAutoMoviePhysicalSupportPatch): number {
        const a: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          chosen.support.position,
          centroid,
        );
        const b: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          other.position,
          centroid,
        );
        const lengths: number = Math.hypot(a.x, a.z) * Math.hypot(b.x, b.z);
        return lengths > 0 ? (a.x * b.x + a.z * b.z) / lengths : 1;
      }
      const partner: IAutoMoviePhysicalSupportPatch | undefined = input.supports
        .filter(
          (other: (typeof input.supports)[number]): boolean =>
            other !== chosen.support &&
            !input.unavailable.includes(other.bone) &&
            input.pattern.limbs.some(
              (limb: (typeof input.pattern.limbs)[number]): boolean =>
                limb.bone === other.bone,
            ),
        )
        .sort(
          (
            a: IAutoMoviePhysicalSupportPatch,
            b: IAutoMoviePhysicalSupportPatch,
          ): number => across(a) - across(b),
        )[0];
      const planned: physicalBalancePair.IPair | undefined = partner
        ? physicalBalancePair.pair(scope, chosen.support, partner)
        : undefined;
      if (partner && planned?.viable)
        return planned.distance < (input.inset ?? 0)
          ? { ...result, state: "supported" }
          : physicalBalancePair.paired(scope, chosen.support, partner, planned);
      // With no step capturing, the pair is taken when it leaves the capture
      // point less past its new support than the best single step (Khadiv et
      // al. 2017, Section III-B).
      if (
        partner &&
        planned &&
        !chosen.viable &&
        planned.violation < chosen.violation
      )
        return physicalBalancePair.paired(scope, chosen.support, partner, planned);
    }
    // A capturing step shorter than the margin is no step: the margin is the
    // centre-of-pressure law's buffer, so the body holds in double support
    // (Pratt et al., M2V2, Section VII-E1: stop in double support).
    if (timing && chosen.viable && chosen.distance < (input.inset ?? 0))
      return { ...result, state: "supported" };
    return {
      ...result,
      state: "recovery",
      step: {
        bone: chosen.support.bone,
        target: chosen.target,
        ...(timing
          ? {
              seconds: chosen.seconds,
              viable: chosen.viable,
              violation: chosen.violation,
            }
          : {}),
      },
    };
  }

  /**
   * The step a request plans next while its limb has not lifted: the best step
   * when its own limb has none, or when the best captures and its own does not;
   * but once its limb has begun unloading, only its own, its place and time
   * planned again and its limb kept, none when its own has no step. A step is
   * committed at its trigger and adapted, never handed to another limb
   * (Khadiv et al. 2017 and Griffin et al.
   * 2017 adapt throughout but never cancel): moving the request after its load
   * has started to leave bounds both limbs' ramps at once.
   *
   * @param input Whether the requested limb has begun unloading, its own limb's
   *   step if it has one, and the best step over every limb.
   * @returns The step to request, or undefined to keep the request as it is.
   */
  export function retarget(
    input: IRetargetInput,
  ): IAutoMoviePhysicalBalance.IResult["step"] {
    if (input.unloading) return input.own;
    return input.own === undefined ||
      (input.best.viable === true && input.own.viable !== true)
      ? input.best
      : input.own;
  }

  /**
   * The capture point a time ahead while the supports hold their centre of
   * pressure at their point nearest it. With the centre of pressure u fixed,
   * the inverted pendulum's capture point moves as u + (xi - u) e^(omega t)
   * (Hof, Gazendam and Sinke 2005, Eq. 3 written for x + v / omega); Pratt et
   * al. (2006) capture at xi only by an instantaneous step.
   *
   * @param capture The present capture point, world metres.
   * @param polygon The supports' convex hull; empty leaves the capture point
   *   where it is.
   * @param elapsed The time ahead times the pendulum frequency, dimensionless.
   * @returns The capture point then, world metres, at the capture point's
   *   height.
   */
  export function diverge(
    capture: IAutoMovieVector3,
    polygon: readonly IAutoMovieVector3[],
    elapsed: number,
  ): IAutoMovieVector3 {
    if (polygon.length === 0 || elapsed <= 0) return { ...capture };
    const pressure: IAutoMovieVector3 = AutoMovieEnginePhysicalBalance.nearest(
      polygon,
      capture,
    );
    const growth: number = Math.exp(elapsed);
    return {
      x: pressure.x + (capture.x - pressure.x) * growth,
      y: capture.y,
      z: pressure.z + (capture.z - pressure.z) * growth,
    };
  }

  /**
   * The point of a horizontal convex polygon nearest a point: the point itself
   * inside, else its projection on the nearest edge.
   *
   * @param polygon The counter-clockwise hull, world metres.
   * @param point The point, world metres.
   * @returns The nearest polygon point at the given point's height.
   */
  export function nearest(
    polygon: readonly IAutoMovieVector3[],
    point: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    if (polygon.length === 1)
      return { x: polygon[0]!.x, y: point.y, z: polygon[0]!.z };
    let inside: boolean = polygon.length >= 3;
    let best: IAutoMovieVector3 = { ...point };
    let distance: number = Infinity;
    for (let i: number = 0; i < polygon.length; i++) {
      const a: IAutoMovieVector3 = polygon[i]!;
      const b: IAutoMovieVector3 = polygon[(i + 1) % polygon.length]!;
      const dx: number = b.x - a.x;
      const dz: number = b.z - a.z;
      const denominator: number = dx * dx + dz * dz;
      const t: number =
        denominator === 0
          ? 0
          : Math.max(
              0,
              Math.min(
                1,
                ((point.x - a.x) * dx + (point.z - a.z) * dz) / denominator,
              ),
            );
      const x: number = a.x + dx * t;
      const z: number = a.z + dz * t;
      const gap: number = Math.hypot(point.x - x, point.z - z);
      if (gap < distance) {
        distance = gap;
        best = { x, y: point.y, z };
      }
      if (dx * (point.z - a.z) - dz * (point.x - a.x) < 0) inside = false;
    }
    return inside ? { ...point } : best;
  }

  /**
   * Whether bounded support recovery is exhausted at one tick.
   *
   * Continuously unrecoverable support starts a clock at its first tick and
   * keeps that start while it lasts; any other assessment clears it. Recovery
   * is exhausted once the clock has run for the policy's duration, inclusive,
   * or at once after a failed landing, which withdraws support rather than
   * inventing a success.
   */
  export function exhaustion(
    input: IAutoMoviePhysicalBalanceExhaustion.IInput,
  ): IAutoMoviePhysicalBalanceExhaustion.IResult {
    /*
     * Whether bounded support recovery is exhausted at one tick.
     *
     * Continuously unrecoverable support starts a clock at its first tick and keeps
     * that start while it lasts; any other assessment clears it. Recovery is
     * exhausted once the clock has run for the policy's duration, inclusive, or at
     * once after a failed landing, which withdraws support rather than inventing a
     * success.
     */
    const lostSince: number | undefined = input.unrecoverable
      ? (input.lostSince ?? input.seconds)
      : undefined;
    return {
      lostSince,
      exhausted:
        input.failedLanding === true ||
        (lostSince !== undefined && input.seconds - lostSince >= input.duration),
    };
  }

  /**
   * Capture-point feedback toward the actual support hull under an explicit
   * root-target travel bound. This requests a bounded motor target adjustment,
   * never an extra force or a pose write. A failed step alone cannot turn off
   * remaining effort: withdrawal additionally requires the declared measured
   * COM-height recovery limit. The provider owns that limit and its meaning.
   */
  export function bracing(
    input: IAutoMoviePhysicalBalanceBracing.IInput,
  ): IAutoMoviePhysicalBalanceBracing.IResult {
    /*
     * Capture-point feedback toward the actual support hull under an explicit
     * root-target travel bound. This requests a bounded motor target adjustment,
     * never an extra force or a pose write. A failed step alone cannot turn off
     * remaining effort: withdrawal additionally requires the declared measured
     * COM-height recovery limit. The provider owns that limit and its meaning.
     */
    if (input.minimumCenterHeight <= 0 || input.maximumRootShift <= 0)
      throw new Error("Invalid physical bracing policy");
    const shift: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    if (input.assessment.outside > 0 && input.assessment.polygon.length) {
      const capture: IAutoMovieVector3 = input.assessment.capturePoint;
      let distance: number = Infinity;
      for (
        let index: number = 0;
        index < input.assessment.polygon.length;
        index++
      ) {
        const a: IAutoMovieVector3 = input.assessment.polygon[index]!;
        const b: IAutoMovieVector3 =
          input.assessment.polygon[
            (index + 1) % input.assessment.polygon.length
          ]!;
        const dx: number = b.x - a.x;
        const dz: number = b.z - a.z;
        const denominator: number = dx * dx + dz * dz;
        const fraction: number =
          denominator === 0
            ? 0
            : Math.max(
                0,
                Math.min(
                  1,
                  ((capture.x - a.x) * dx + (capture.z - a.z) * dz) / denominator,
                ),
              );
        const x: number = a.x + dx * fraction - capture.x;
        const z: number = a.z + dz * fraction - capture.z;
        const length: number = Math.hypot(x, z);
        if (length >= distance) continue;
        distance = length;
        const scale: number = Math.min(
          1,
          input.maximumRootShift / Math.max(length, Number.MIN_VALUE),
        );
        shift.x = x * scale;
        shift.z = z * scale;
      }
    }
    return {
      rootStrength:
        input.exhausted &&
        input.center.y - input.floor < input.minimumCenterHeight
          ? 0
          : 1,
      shift,
    };
  }

  /**
   * The completed fitted balance reference at a replan boundary and the
   * authored placements at that same boundary. A replan in the next interval
   * starts from the previous plan's endpoint; a revision inside the interval
   * starts at the preceding native tick of the previous plan. Without a
   * contiguous previous plan there is no completed reference.
   */
  export function reference(
    input: IAutoMoviePhysicalBalanceReference.IInput,
  ): IAutoMoviePhysicalBalanceReference.IResult {
    /*
     * The completed fitted balance reference at a replan boundary and the authored
     * placements at that same boundary. A replan in the next interval starts from
     * the previous plan's endpoint; a revision inside the interval starts at the
     * preceding native tick of the previous plan. Without a contiguous previous
     * plan there is no completed reference.
     */
    const previous: IAutoMoviePhysicalTargetInterval.IPlan | undefined =
      input.previous;
    if (previous?.step === input.step - 1)
      return {
        completed: previous.targets,
        before: input.body.targets[input.step - 1]!.segments,
      };
    if (previous?.step !== input.step) return undefined;
    const fraction: number = Math.max(
      0,
      Math.min(1, input.start * input.rate - (input.step - 1)),
    );
    return {
      completed: Object.fromEntries(
        Object.entries(AutoMovieEnginePhysicalTargetInterval.sample(previous, input.start, input.rate)).map(
          ([bone, goal]: [string, IAutoMovieSamplePhysicalTarget.IResult]): [
            string,
            IAutoMovieRigidTransform,
          ] => [bone, goal.pose],
        ),
      ),
      before: Object.fromEntries(
        input.body.profile.segments.map(
          (
            segment: IAutoMoviePhysicalSegment,
          ): [string, IAutoMovieRigidTransform] => [
            segment.bone,
            samplePhysicalTarget(
              input.body.targets[input.step - 1]!.segments[segment.bone]!,
              input.target.segments[segment.bone]!,
              fraction,
              input.rate,
            ).pose,
          ],
        ),
      ),
    };
  }

  /**
   * Fit world support intent in the measured floating-base frame. Reach-derived
   * lowering remains a separate root motor request; no lowered virtual root is
   * passed off as the actual stance frame.
   */
  export function planTargets(
    input: IAutoMoviePlanPhysicalBalanceTargets.IInput,
  ): IAutoMoviePlanPhysicalSupportTargets.IResult {
    /*
     * Fit world support intent in the measured floating-base frame. Reach-derived
     * lowering remains a separate root motor request; no lowered virtual root is
     * passed off as the actual stance frame.
     */
    const original: IAutoMovieRigidTransform = input.targets[input.root.bone]!;
    const targets: Record<string, IAutoMovieRigidTransform> =
      AutoMovieEnginePhysics.rebasePhysicalTargets(
        input.seed ?? input.targets,
        input.root.bone,
        input.root.pose,
      );
    const goals: Record<string, IAutoMovieVector3> = Object.fromEntries(
      input.pattern.limbs.map(
        (
          limb: IAutoMovieFootfallPattern["limbs"][number],
        ): [string, IAutoMovieVector3] => [
          limb.bone,
          input.goals[limb.bone] ??
            AutoMovieEnginePhysics.physicalSupportPoint(input.targets[limb.bone]!, limb.localPoint),
        ],
      ),
    );
    const rootDrop: number = AutoMovieEnginePhysics.physicalSupportRootDrop({
      ...input,
      targets: AutoMovieEnginePhysics.rebasePhysicalTargets(
        input.targets,
        input.root.bone,
        input.intent ?? original,
      ),
      goals,
    });
    const fitted: IAutoMoviePlanPhysicalFloorSupportTargets.IResult =
      AutoMovieEnginePhysics.planPhysicalFloorSupportTargets({
        ...input,
        targets,
        goals,
        endpointHeights: Object.fromEntries(
          input.planted.map((bone: string): [string, number] => [
            bone,
            goals[bone]!.y,
          ]),
        ),
        maximumRootDrop: 0,
        passes: 1,
      });
    return { targets: fitted.targets, residuals: fitted.residuals, rootDrop };
  }

  /**
   * What the balance controller reads of one body this substep, shared by its
   * phases (`AutoMovieEnginePhysicalBalance.advance`): the segments' actual
   * state, the supports' measured loads, the authored placements and the
   * policy's limbs. Every reading is a function of the input alone; nothing
   * here writes a body or the recovery's state, and a reading that depends on
   * the state takes the part of it that it reads as an argument.
   *
   * @param input The body's profile, segments, policy, authored placements and
   *   endpoint velocities, the endpoints authored motion owns, the present
   *   local seconds, the substep, gravity's magnitude, the floor's height and
   *   the supports.
   * @returns The readings: the mass centre's position and velocity and the root
   *   segment found now, the rest computed when asked for.
   */
  export function sense(
    input: AutoMovieEnginePhysicalBalanceTypes.ISenseInput,
  ): AutoMovieEnginePhysicalBalanceTypes.ISense {
    /*
     * What the balance controller reads of one body this substep, shared by its
     * phases (`advancePhysicalBalance`): the segments' actual state, the supports'
     * measured loads, the authored placements and the policy's limbs. Every reading
     * is a function of the input alone; nothing here writes a body or the
     * recovery's state, and a reading that depends on the state takes the part of
     * it that it reads as an argument.
     * Parameter input: The body's profile, segments, policy, authored placements and
     * endpoint velocities, the endpoints authored motion owns, the present local
     * seconds, the substep, gravity's magnitude, the floor's height and the
     * supports.
     * Returns: The readings: the mass centre's position and velocity and the root
     * segment found now, the rest computed when asked for.
     */
    const limbs: readonly AutoMovieEnginePhysicalBalanceTypes.ILimb[] =
      input.policy.pattern.limbs;
    let center: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    let velocity: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    for (const [index, segment] of input.profile.segments.entries()) {
      const rigid: AutoMovieEngineXpbdBody = input.segments[index]!;
      center = AutoMovieEngineVector3.add(
        center,
        AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.add(
            rigid.translation(),
            AutoMovieEngineQuaternion.rotateVector(
              rigid.rotation(),
              segment.centerOfMass,
            ),
          ),
          segment.mass / input.profile.mass,
        ),
      );
      velocity = AutoMovieEngineVector3.add(
        velocity,
        AutoMovieEngineVector3.scale(
          rigid.velocityAtPoint(
            AutoMovieEngineVector3.add(
              rigid.translation(),
              AutoMovieEngineQuaternion.rotateVector(
                rigid.rotation(),
                segment.centerOfMass,
              ),
            ),
          ),
          segment.mass / input.profile.mass,
        ),
      );
    }

    // The root segment: the one no joint has as its child.
    const root: IAutoMoviePhysicalSegment = input.profile.segments.find(
      (segment: IAutoMoviePhysicalSegment): boolean =>
        !input.profile.joints.some((joint) => joint.child === segment.bone),
    )!;

    function limb(bone: string): AutoMovieEnginePhysicalBalanceTypes.ILimb {
      return limbs.find(
        (candidate: AutoMovieEnginePhysicalBalanceTypes.ILimb): boolean =>
          candidate.bone === bone,
      )!;
    }
    function authored(bone: string): IAutoMovieVector3 {
      return AutoMovieEnginePhysics.physicalSupportPoint(input.targets[bone]!, limb(bone).localPoint);
    }
    function actual(bone: string): IAutoMovieVector3 {
      const rigid: AutoMovieEngineXpbdBody =
        input.segments[physicalSegmentIndex(input.profile, bone)]!;
      return AutoMovieEnginePhysics.physicalSupportPoint(
        { position: rigid.translation(), rotation: rigid.rotation() },
        limb(bone).localPoint,
      );
    }
    function footprint(
      of: AutoMovieEnginePhysicalBalanceTypes.ILimb,
      state: Readonly<
        Pick<IAutoMoviePhysicalRecoveryState, "seating" | "offsets">
      >,
      at?: IAutoMovieVector3,
    ): IAutoMoviePhysicalSupportPatch {
      // A seated foot bears with its outline where it is planted: its authored
      // pose moved by its landed offset. An unseated one bears on its face at
      // its present pose, the edge it rolled onto (`AutoMovieEnginePhysicalStanceBalance
    // .support`).
      const seat = state.seating?.[of.bone];
      const offset: IAutoMovieVector3 =
        at !== undefined
          ? AutoMovieEngineVector3.subtract(at, authored(of.bone))
          : (state.offsets[of.bone] ?? { x: 0, y: 0, z: 0 });
      const points: IAutoMovieVector3[] = physicalSupportFootprint(
        input.profile,
        at !== undefined || (seat && (seat.flat ?? 1) > 0)
          ? (carrier: string): IAutoMovieRigidTransform | undefined => {
              const pose: IAutoMovieRigidTransform | undefined =
                input.targets[carrier];
              return pose === undefined
                ? undefined
                : {
                    position: AutoMovieEngineVector3.add(pose.position, {
                      x: offset.x,
                      y: 0,
                      z: offset.z,
                    }),
                    rotation: pose.rotation,
                  };
            }
          : physicalSupportFootprint.native(input.profile, input.segments),
        of,
        input.floor,
      );
      if (points.length === 0) {
        const standing: IAutoMovieVector3 = actual(of.bone);
        points.push({ x: standing.x, y: input.floor, z: standing.z });
      }
      return {
        bone: of.bone,
        points,
        position: AutoMovieEngineVector3.scale(
          points.reduce(
            (
              sum: IAutoMovieVector3,
              point: IAutoMovieVector3,
            ): IAutoMovieVector3 => AutoMovieEngineVector3.add(sum, point),
            { x: 0, y: 0, z: 0 },
          ),
          1 / points.length,
        ),
      };
    }

    return {
      ...input,
      limbs,
      center,
      velocity,
      weight: input.profile.mass * input.gravity,
      root: { segment: root, body: input.segments[physicalSegmentIndex(input.profile, root.bone)]! },
      limb,
      load: (bone: string): number =>
        (input.supports.find(
          (support: IAutoMovieCollectPhysicalSupports.ISupport): boolean =>
            support.bone === bone,
        )?.impulse ?? 0) / input.dt,
      touching: (bone: string): boolean =>
        (input.supports.find(
          (support: IAutoMovieCollectPhysicalSupports.ISupport): boolean =>
            support.bone === bone,
        )?.samples.length ?? 0) > 0,
      grounded: (of: AutoMovieEnginePhysicalBalanceTypes.ILimb): boolean =>
        physicalSupportFootprint.grounded(
          input.profile,
          physicalSupportFootprint.native(input.profile, input.segments),
          of,
          input.floor,
        ),
      spread: (bone: string): number => {
        const segment: IAutoMoviePhysicalSegment | undefined =
          input.profile.segments.find(
            (candidate: IAutoMoviePhysicalSegment): boolean =>
              candidate.bone === bone,
          );
        const goal: IAutoMovieRigidTransform | undefined = input.targets[bone];
        const rigid: AutoMovieEngineXpbdBody | undefined =
          input.segments[physicalSegmentIndex(input.profile, bone)];
        if (!segment || !goal || !rigid) return 0;
        const vertices: IAutoMovieVector3[] = physicalSupportFootprint
          .colliders(segment)
          .flatMap(
            (shape: IAutoMoviePhysicalShape): readonly IAutoMovieVector3[] =>
              physicalSupportFootprint.corners(shape) ?? [],
          );
        if (vertices.length === 0) return 0;
        const planted: number[] = vertices.map(
          (vertex: IAutoMovieVector3): number =>
            AutoMovieEnginePhysics.physicalSupportPoint(goal, vertex).y,
        );
        const lowest: number = Math.min(...planted);
        const pose: IAutoMovieRigidTransform = {
          position: rigid.translation(),
          rotation: rigid.rotation(),
        };
        const heights: number[] = vertices
          .filter(
            (_: IAutoMovieVector3, index: number): boolean =>
              planted[index]! <=
              lowest + AutoMovieEnginePhysicalStanceBalance.LIFT,
          )
          .map(
            (vertex: IAutoMovieVector3): number =>
              AutoMovieEnginePhysics.physicalSupportPoint(pose, vertex).y,
          );
        return Math.max(...heights) - Math.min(...heights);
      },
      authored,
      actual,
      latch: (
        of: AutoMovieEnginePhysicalBalanceTypes.ILimb,
      ): NonNullable<AutoMovieEnginePhysicalStanceSeat.ISeat["anchor"]> => ({
        point: actual(of.bone),
        rotation: { ...input.segments[physicalSegmentIndex(input.profile, of.bone)]!.rotation() },
      }),
      legMass: (of: AutoMovieEnginePhysicalBalanceTypes.ILimb): number =>
        [...of.chain, ...(of.contacts ?? [])]
          .filter((bone, index, list) => list.indexOf(bone) === index)
          .reduce(
          (sum: number, bone: string): number =>
            sum +
            (input.profile.segments.find(
              (candidate: IAutoMoviePhysicalSegment): boolean =>
                candidate.bone === bone,
            )?.mass ?? 0),
          0,
        ),
      hang: (of: AutoMovieEnginePhysicalBalanceTypes.ILimb): number => {
        const at: IAutoMovieVector3 = actual(of.bone);
        const shift: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          at,
          authored(of.bone),
        );
        return AutoMovieEnginePhysicalSwingReference.hang({
          profile: input.profile,
          carriers: of.contacts ?? [of.bone],
          planned: (bone: string): IAutoMovieRigidTransform | undefined => {
            const goal: IAutoMovieRigidTransform | undefined =
              input.targets[bone];
            return goal
              ? {
                  position: AutoMovieEngineVector3.add(goal.position, shift),
                  rotation: goal.rotation,
                }
              : undefined;
          },
          endpoint: at,
          planted: (bone: string): IAutoMovieRigidTransform | undefined =>
            input.targets[bone],
          rest: authored(of.bone),
        });
      },
      footprint,
      inset: (
        bone: string,
        offsets: IAutoMoviePhysicalRecoveryState["offsets"],
      ): IAutoMovieVector3 => {
        const patch: IAutoMoviePhysicalSupportPatch = footprint(
          limb(bone),
          { offsets },
          AutoMovieEngineVector3.add(
            authored(bone),
            offsets[bone] ?? { x: 0, y: 0, z: 0 },
          ),
        );
        const endpoint: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          authored(bone),
          offsets[bone] ?? { x: 0, y: 0, z: 0 },
        );
        return {
          x: patch.position.x - endpoint.x,
          y: 0,
          z: patch.position.z - endpoint.z,
        };
      },
    };
  }

  /**
   * The whole-body momentum task of a root under internal actuation: the ground
   * reaction the supports should give, about the mass center.
   *
   * The ground reaction changes the whole body's momentum, so the task that
   * asks it is a momentum task (Herzog, Rotella, Mason, Grimminger, Schaal and
   * Righetti 2016; Orin, Goswami and Lee 2013, "Centroidal dynamics of a
   * humanoid robot"): its force tracks the mass center, `F = K (c_ref - c) - D
   * (c' - c'_ref) - m g`, and its moment about the mass center, where gravity
   * has none, is the trunk's orientation demand. The reference is the mass
   * center the target pose puts there once its root stands at the root's goal,
   * so the root's own shifts (recovery, lowering) move it with the root. A root
   * error read on the root body alone would leave the mass center free whenever
   * the limbs carry it while the root holds still.
   *
   * @param input The body's segments, goals, gains and demands.
   * @returns The task: the mass center, the force and the moment.
   */
  export function centroidalTask(
    input: AutoMovieEnginePhysicalBalanceTypes.ICentroidalTaskInput,
  ): AutoMovieEngineXpbdWorld.IRootTask {
    /*
     * The whole-body momentum task of a root under internal actuation: the ground
     * reaction the supports should give, about the mass center.
     *
     * The ground reaction changes the whole body's momentum, so the task that asks
     * it is a momentum task (Herzog, Rotella, Mason, Grimminger, Schaal and
     * Righetti 2016; Orin, Goswami and Lee 2013, "Centroidal dynamics of a humanoid
     * robot"): its force tracks the mass center, `F = K (c_ref - c) - D (c' -
     * c'_ref) - m g`, and its moment about the mass center, where gravity has none,
     * is the trunk's orientation demand. The reference is the mass center the
     * target pose puts there once its root stands at the root's goal, so the root's
     * own shifts (recovery, lowering) move it with the root. A root error read on
     * the root body alone would leave the mass center free whenever the limbs carry
     * it while the root holds still.
     * Parameter input: The body's segments, goals, gains and demands.
     * Returns: The task: the mass center, the force and the moment.
     */
    let mass: number = 0;
    let center: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    let velocity: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    let planned: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    let plannedVelocity: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    for (const [index, segment] of input.profile.segments.entries()) {
      const rigid: AutoMovieEngineXpbdBody = input.segments[index]!;
      const goal: IAutoMovieSamplePhysicalTarget.IResult =
        input.goals[segment.bone]!;
      const at: IAutoMovieVector3 = rigid.worldCom();
      const aim: IAutoMovieVector3 = AutoMovieEnginePhysics.physicalSupportPoint(
        goal.pose,
        segment.centerOfMass,
      );
      mass += segment.mass;
      center = AutoMovieEngineVector3.add(center, AutoMovieEngineVector3.scale(at, segment.mass));
      velocity = AutoMovieEngineVector3.add(
        velocity,
        AutoMovieEngineVector3.scale(rigid.velocityAtPoint(at), segment.mass),
      );
      planned = AutoMovieEngineVector3.add(planned, AutoMovieEngineVector3.scale(aim, segment.mass));
      plannedVelocity = AutoMovieEngineVector3.add(
        plannedVelocity,
        AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.add(
            goal.velocity,
            AutoMovieEngineVector3.cross(
              goal.angularVelocity,
              AutoMovieEngineVector3.subtract(aim, goal.pose.position),
            ),
          ),
          segment.mass,
        ),
      );
    }
    const root: IAutoMovieSamplePhysicalTarget.IResult = input.goals[input.root]!;
    const reference: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.scale(planned, 1 / mass),
      AutoMovieEngineVector3.subtract(input.rootGoal, root.pose.position),
    );
    const referenceVelocity: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.scale(plannedVelocity, 1 / mass),
      AutoMovieEngineVector3.subtract(input.rootVelocity, root.velocity),
    );
    const origin: IAutoMovieVector3 = AutoMovieEngineVector3.scale(center, 1 / mass);
    let force: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      AutoMovieEnginePhysicalTracking.force(
        AutoMovieEngineVector3.subtract(reference, origin),
        AutoMovieEngineVector3.subtract(AutoMovieEngineVector3.scale(velocity, 1 / mass), referenceVelocity),
        mass,
        input.stiffness,
        input.damping,
        input.maximumForce,
        input.dt,
      ),
      input.weight,
    );
    const magnitude: number = AutoMovieEngineVector3.length(force);
    if (magnitude > input.maximumForce)
      force = AutoMovieEngineVector3.scale(force, input.maximumForce / magnitude);
    return { origin, force, torque: input.torque };
  }

  /**
   * One solve of IHMC's capture-point feedback program over x = (dCoP, dCMP):
   * the centre of pressure's offset from its feed-forward and the pivot's
   * offset from the centre of pressure, with the angular momentum on, as Zulu's
   * `useAngularMomentum` sets it.
   *
   * Every term is in the reference's 1/2 x^T H x - h^T x form
   * (`ICPControllerQPSolver` l.45-53, l.861): a task (x - o)^T W (x - o) adds W
   * to H and W o to h. The program is strictly convex, the CoP and CMP feedback
   * weights being positive definite, so its minimizer is unique and the
   * reference's warm-started active set (l.865-866) changes only the
   * iterations; `solveDenseActiveSet` solves it cold.
   *
   * A program the solver cannot solve gives null, as `solve()` returns false
   * then (l.871-882).
   *
   * @param input The program's terms. Points and matrices are in the caller's
   *   horizontal frame, metres; weights are the reference's, the rate weights
   *   already divided by the control period squared.
   * @returns The feedback pair, or null.
   */
  export function icpControllerQp(
    input: AutoMovieEnginePhysicalBalanceTypes.IIcpControllerQpInput,
  ): AutoMovieEnginePhysicalBalanceTypes.IIcpControllerQpSolution | null {
    /*
     * One solve of IHMC's capture-point feedback program over x = (dCoP, dCMP): the
     * centre of pressure's offset from its feed-forward and the pivot's offset from
     * the centre of pressure, with the angular momentum on, as Zulu's
     * `useAngularMomentum` sets it.
     *
     * Every term is in the reference's 1/2 x^T H x - h^T x form
     * (`ICPControllerQPSolver` l.45-53, l.861): a task (x - o)^T W (x - o) adds W
     * to H and W o to h. The program is strictly convex, the CoP and CMP feedback
     * weights being positive definite, so its minimizer is unique and the
     * reference's warm-started active set (l.865-866) changes only the iterations;
     * `solveDenseActiveSet` solves it cold.
     *
     * A program the solver cannot solve gives null, as `solve()` returns false then
     * (l.871-882).
     * Parameter input: The program's terms. Points and matrices are in the caller's
     * horizontal frame, metres; weights are the reference's, the rate weights
     * already divided by the control period squared.
     * Returns: The feedback pair, or null.
     * ://github.com/ihmcrobotics/ihmc-open-robotics-software/blob/4d2cfccb1e2307d7c98455d4bb942ca8742839c2/ihmc-common-walking-control-modules/src/main/java/us/ihmc/commonWalkingControlModules/capturePoint/controller/ICPControllerQPSolver.java
     * ://github.com/ihmcrobotics/ihmc-open-robotics-software/blob/4d2cfccb1e2307d7c98455d4bb942ca8742839c2/ihmc-common-walking-control-modules/src/main/java/us/ihmc/commonWalkingControlModules/capturePoint/controller/ICPControllerQPInputCalculator.java
     * ://github.com/ihmcrobotics/ihmc-open-robotics-software/blob/4d2cfccb1e2307d7c98455d4bb942ca8742839c2/ihmc-common-walking-control-modules/src/main/java/us/ihmc/commonWalkingControlModules/capturePoint/controller/ICPControllerQPConstraintCalculator.java
     * @see https://github.com/ihmcrobotics/ihmc-open-robotics-software/blob/4d2cfccb1e2307d7c98455d4bb942ca8742839c2/ihmc-common-walking-control-modules/src/main/java/us/ihmc/commonWalkingControlModules/capturePoint/controller/ICPControllerQPSolver.java
     * @see https://github.com/ihmcrobotics/ihmc-open-robotics-software/blob/4d2cfccb1e2307d7c98455d4bb942ca8742839c2/ihmc-common-walking-control-modules/src/main/java/us/ihmc/commonWalkingControlModules/capturePoint/controller/ICPControllerQPInputCalculator.java
     * @see https://github.com/ihmcrobotics/ihmc-open-robotics-software/blob/4d2cfccb1e2307d7c98455d4bb942ca8742839c2/ihmc-common-walking-control-modules/src/main/java/us/ihmc/commonWalkingControlModules/capturePoint/controller/ICPControllerQPConstraintCalculator.java
     */
    const h: number[][] = Array.from({ length: 4 }, (): number[] =>
      new Array<number>(4).fill(0),
    );
    const g: number[] = new Array<number>(4).fill(0);

    // CoP feedback minimization dCoP^T Q dCoP (l.605-609; InputCalculator
    // l.35-38, l.216-224) and CMP feedback minimization dCMP^T Q dCMP
    // (l.614-618; l.50-53, l.234-242).
    addBlock(h, 0, 0, input.copWeight);
    addBlock(h, 2, 2, diagonal(input.cmpWeight));

    // Feedback rate (l.623-633; InputCalculator l.65-102, l.177-192,
    // l.252-261): each feedback toward its previous solution at the CoP-CMP
    // rate weight, and the total feedback dCoP + dCMP toward the previous
    // total at the feedback rate weight, whose cross blocks couple the two.
    // The previous total is their sum (l.913-918).
    const total: AutoMovieEnginePhysicalPlanarPolygon.IPoint = {
      x: input.previous.cop.x + input.previous.cmp.x,
      y: input.previous.cop.y + input.previous.cmp.y,
    };
    quadraticTask(h, g, 0, input.copCmpRateWeight, input.previous.cop);
    quadraticTask(h, g, 2, input.copCmpRateWeight, input.previous.cmp);
    quadraticTask(h, g, 0, input.rateWeight, total);
    quadraticTask(h, g, 2, input.rateWeight, total);
    addBlock(h, 0, 2, diagonal(input.rateWeight));
    addBlock(h, 2, 0, diagonal(input.rateWeight));

    // Dynamics (l.748-752; InputCalculator l.107-137, l.271-280): J x = e with
    // J = [K^-1, K^-1], weighted by w I: J^T w J into H and J^T w e into h.
    const inverse: AutoMovieEnginePhysicalBalanceTypes.IIcpControllerQpMatrix =
      AutoMovieEngineMatrix2.inverse(input.gains);
    const jacobian: number[][] = [0, 1].map((r: number): number[] => [
      inverse[r]![0],
      inverse[r]![1],
      inverse[r]![0],
      inverse[r]![1],
    ]);
    const dynamicsH: number[][] = Array.from(
      { length: 4 },
      (_: unknown, i: number): number[] =>
        Array.from(
          { length: 4 },
          (__: unknown, j: number): number =>
            input.dynamicsWeight *
            (jacobian[0]![i]! * jacobian[0]![j]! +
              jacobian[1]![i]! * jacobian[1]![j]!),
        ),
    );
    const dynamicsG: number[] = Array.from(
      { length: 4 },
      (_: unknown, i: number): number =>
        input.dynamicsWeight *
        (jacobian[0]![i]! * input.error.x + jacobian[1]![i]! * input.error.y),
    );
    submit(h, g, dynamicsH, dynamicsG);

    // Feedback direction (l.765-772; InputCalculator l.143-165): the cross
    // product of the feedback with the desired direction, d_y (dCoP + dCMP)_x
    // - d_x (dCoP + dCMP)_y, driven to zero. The reference multiply-adds this
    // row into the dynamics task's own input, never reset in between, and
    // submits that input again (l.770-771), so the program counts the
    // dynamics task twice whenever the direction weight is not zero; this
    // port keeps that. The direction is normalized as `setDesiredFeedbackDirection`
    // does (l.500-505): a zero direction has no normal, where the reference's
    // division gives not a number and its program fails, so the program fails
    // here before dividing.
    if (input.directionWeight !== 0) {
      const norm: number = Math.hypot(input.direction.x, input.direction.y);
      if (norm === 0) return null;
      const d: AutoMovieEnginePhysicalPlanarPolygon.IPoint = {
        x: input.direction.x * (1 / norm),
        y: input.direction.y * (1 / norm),
      };
      const row: number[] = [d.y, -d.x, d.y, -d.x];
      for (let i: number = 0; i < 4; i++)
        for (let j: number = 0; j < 4; j++)
          dynamicsH[i]![j]! += input.directionWeight * row[i]! * row[j]!;
      submit(h, g, dynamicsH, dynamicsG);
    }

    const rows: AutoMovieEnginePhysics.ISolveDenseActiveSetRow[] = [
      ...copRows(input),
      ...magnitudeRows(input.maximum),
      ...rateRows(input.rate, total),
    ];
    const solution: number[] | null = AutoMovieEnginePhysics.solveDenseActiveSet({
      quadratic: h,
      linear: g,
      rows,
    });
    return solution
      ? {
          cop: { x: solution[0]!, y: solution[1]! },
          cmp: { x: solution[2]!, y: solution[3]! },
        }
      : null;
  }

  /**
   * A biped's response to a stated disturbance, prepared once for the span:
   * IHMC 201903's push recovery and capture-point plans laid from the state
   * just after the first push, every moving span a closed-form curve between
   * the few branch points where the response changes, and `sample(t)` a pure
   * evaluation at any time in any order.
   *
   * Branch points, and what each does as the reference's states do:
   *
   * - A push: the centre of mass's velocity jumps by the push's impulse over the
   *   mass, the capture point by that over omega. In double support the push
   *   recovery's fall test runs
   *   (`AutoMovieEnginePhysicalPushRecovery.doubleSupport`), and a fall
   *   triggers a step the policy's reaction time after the capture point left
   *   the support; in single support the footstep is checked again against the
   *   capture region with the swing time left and, when it moves, the plan is
   *   made again from then (`WalkingSingleSupportState` l.136-163) and the
   *   swing foot's cubic re-aimed from where it is.
   * - The trigger: the footstep in the support foot's one-step capture region
   *   (`AutoMovieEnginePhysicalPushRecovery.checkAndUpdate`) and the
   *   single-support plan to it
   *   (`AutoMovieEnginePhysicalIcpPlanner.singleSupport`).
   * - The touchdown, the swing time after the trigger (`ZULU.swingTime`): the
   *   transfer to standing (`AutoMovieEnginePhysicalIcpPlanner.toStanding`),
   *   done once its duration has run and the capture point is within
   *   `maxErrorToStanding` of its hold (`TransferToStandingState.isDone`),
   *   found in closed form from the error's decay.
   * - A fall: no capturable footstep, the one-step capture region empty at the
   *   trigger or after a push in single support, ends the response there; the
   *   body is handed back to the physics, which takes the fall's contacts.
   * - Standing: the cubic to the authored capture point
   *   (`AutoMovieEnginePhysicalIcpPlanner.standing`), and at its end the
   *   authored capture point at rest.
   *
   * Between them each plan's capture point xi_d is a chain of closed forms read
   * off the built plan on fixed soles: an exponential from a constant pivot, q
   *
   * - R e^(omega t), or a cubic, a0 + a1 t + a2 t^2 + a3 t^3. The ICP controller
   *   acts on the error e = xi - xi_d (`AutoMovieEnginePhysicalIcpController`,
   *   Zulu's gains):
   *
   * - Its proportional law, the pivot xi_d - xi_d' / omega + (1 + K_p) e, gives
   *   e(t) = e0 e^(-omega K_p t) along and across the plan's motion, split at
   *   each piece's start, a plan at rest taking the across gain both ways.
   * - Its centre-of-pressure constraint: while that pivot lies outside the
   *   support, the program holds it on the support, the projection of the
   *   unconstrained one taken as the piece starts, and xi(t) = cmp + (xi0 -
   *   cmp) e^(omega t) (`CapturePointTools.computeDesiredCapturePointPosition`)
   *   until the unconstrained pivot comes back inside, found in closed form
   *   where xi_d has a constant pivot, its path then a line; over a cubic it is
   *   held to the cubic's end.
   *
   * The centre of mass follows c' = omega (xi - c) in closed form on each
   * piece: a constant pivot's response (`CoMIntegrationTools
   * .integrateCoMPositionWithConstantCMP`), a cubic's
   * (`integrateCoMPositionOverPolynomial`), and an error term b e^(-lambda
   * t)'s, b omega / (omega - lambda) e^(-lambda t), with the homogeneous
   * e^(-omega t) term carrying the piece's initial value. The ground's reaction
   * is the pendulum's: m omega^2 (c - cmp) across the floor and the weight up,
   * at the pivot, shared between two planted feet by the pivot's place along
   * the line between them.
   *
   * A swing foot follows the planner's velocity-constrained cubic to its
   * footstep at rest (`AutoMovieEnginePhysicalIcpPlannerTools.cubic`), on the
   * floor as the recovery step's clearance is zero.
   *
   * Points are world floor points (x, z), metres; times local seconds.
   *
   * @param input The state just after the first push and the pushes after it.
   * @returns The prepared span.
   */
  export function prepareDisturbanceSpan(
    input: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanInput,
  ): AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanResult {
    /*
     * A biped's response to a stated disturbance, prepared once for the span: IHMC
     * 201903's push recovery and capture-point plans laid from the state just after
     * the first push, every moving span a closed-form curve between the few branch
     * points where the response changes, and `sample(t)` a pure evaluation at any
     * time in any order.
     *
     * Branch points, and what each does as the reference's states do:
     *
     * - A push: the centre of mass's velocity jumps by the push's impulse over the
     *   mass, the capture point by that over omega. In double support the push
     *   recovery's fall test runs (`AutoMovieEnginePhysicalPushRecovery.doubleSupport`), and a
     *   fall triggers a step the policy's reaction time after the capture point
     *   left the support; in single support the footstep is checked again against
     *   the capture region with the swing time left and, when it moves, the plan is
     *   made again from then (`WalkingSingleSupportState` l.136-163) and the swing
     *   foot's cubic re-aimed from where it is.
     * - The trigger: the footstep in the support foot's one-step capture region
     *   (`AutoMovieEnginePhysicalPushRecovery.checkAndUpdate`) and the single-support plan to it
     *   (`AutoMovieEnginePhysicalIcpPlanner.singleSupport`).
     * - The touchdown, the swing time after the trigger (`ZULU.swingTime`): the
     *   transfer to standing (`AutoMovieEnginePhysicalIcpPlanner.toStanding`), done once its
     *   duration has run and the capture point is within `maxErrorToStanding` of
     *   its hold (`TransferToStandingState.isDone`), found in closed form from the
     *   error's decay.
     * - A fall: no capturable footstep, the one-step capture region empty at the
     *   trigger or after a push in single support, ends the response there; the
     *   body is handed back to the physics, which takes the fall's contacts.
     * - Standing: the cubic to the authored capture point
     *   (`AutoMovieEnginePhysicalIcpPlanner.standing`), and at its end the authored capture point
     *   at rest.
     *
     * Between them each plan's capture point xi_d is a chain of closed forms read
     * off the built plan on fixed soles: an exponential from a constant pivot, q +
     * r e^(omega t), or a cubic, a0 + a1 t + a2 t^2 + a3 t^3. The ICP controller
     * acts on the error e = xi - xi_d (`AutoMovieEnginePhysicalIcpController`, Zulu's gains):
     *
     * - Its proportional law, the pivot xi_d - xi_d' / omega + (1 + K_p) e, gives
     *   e(t) = e0 e^(-omega K_p t) along and across the plan's motion, split at
     *   each piece's start, a plan at rest taking the across gain both ways.
     * - Its centre-of-pressure constraint: while that pivot lies outside the support,
     *   the program holds it on the support, the projection of the unconstrained
     *   one taken as the piece starts, and xi(t) = cmp + (xi0 - cmp) e^(omega t)
     *   (`CapturePointTools.computeDesiredCapturePointPosition`) until the
     *   unconstrained pivot comes back inside, found in closed form where xi_d has
     *   a constant pivot, its path then a line; over a cubic it is held to the
     *   cubic's end.
     *
     * The centre of mass follows c' = omega (xi - c) in closed form on each piece:
     * a constant pivot's response (`CoMIntegrationTools
     * .integrateCoMPositionWithConstantCMP`), a cubic's
     * (`integrateCoMPositionOverPolynomial`), and an error term b e^(-lambda t)'s,
     * b omega / (omega - lambda) e^(-lambda t), with the homogeneous e^(-omega t)
     * term carrying the piece's initial value. The ground's reaction is the
     * pendulum's: m omega^2 (c - cmp) across the floor and the weight up, at the
     * pivot, shared between two planted feet by the pivot's place along the line
     * between them.
     *
     * A swing foot follows the planner's velocity-constrained cubic to its footstep
     * at rest (`AutoMovieEnginePhysicalIcpPlannerTools.cubic`), on the floor as the recovery
     * step's clearance is zero.
     *
     * Points are world floor points (x, z), metres; times local seconds.
     * Parameter input: The state just after the first push and the pushes after it.
     * Returns: The prepared span.
     * ://github.com/ihmcrobotics/ihmc-open-robotics-software/blob/201903_Stable/ihmc-common-walking-control-modules/src/main/java/us/ihmc/commonWalkingControlModules/capturePoint/CapturePointTools.java
     * ://github.com/ihmcrobotics/ihmc-open-robotics-software/blob/201903_Stable/ihmc-common-walking-control-modules/src/main/java/us/ihmc/commonWalkingControlModules/capturePoint/CoMIntegrationTools.java
     * @see https://github.com/ihmcrobotics/ihmc-open-robotics-software/blob/201903_Stable/ihmc-common-walking-control-modules/src/main/java/us/ihmc/commonWalkingControlModules/capturePoint/CapturePointTools.java
     * @see https://github.com/ihmcrobotics/ihmc-open-robotics-software/blob/201903_Stable/ihmc-common-walking-control-modules/src/main/java/us/ihmc/commonWalkingControlModules/capturePoint/CoMIntegrationTools.java
     */
    const scope: AutoMovieEnginePhysicalDisturbanceResponse.IResponse = AutoMovieEnginePhysicalDisturbanceResponse.create(input);
    const { omega, t0, pieces, branches, tolerance, across, swings, contacts } =
      scope;

    AutoMovieEnginePhysicalDisturbanceResponse.test(scope);
    for (let guard: number = 0; guard < 256; ++guard) {
      const push: number = scope.pushes[0]?.seconds ?? Number.POSITIVE_INFINITY;
      const event: number =
        scope.mode === "single"
          ? scope.step!.touchdown
          : scope.trigger !== undefined
            ? scope.trigger.at
            : scope.hold !== undefined
              ? scope.hold.done
              : (scope.standingEnd ?? Number.POSITIVE_INFINITY);
      const next: number = Math.min(push, event);
      scope.state = AutoMovieEnginePhysicalDisturbanceFollow.follow(pieces, {
        phase: scope.mode,
        reference: scope.reference,
        support: AutoMovieEnginePhysicalDisturbanceResponse.supportOf(AutoMovieEnginePhysicalDisturbanceResponse.planted(scope)),
        start: scope.t,
        end: next,
        xi: scope.state.xi,
        c: scope.state.c,
        omega,
      });
      if (next === Infinity) break;
      scope.t = next;

      // A push, the trigger, the touchdown, the transfer to standing's exit
      // and the standing cubic's end, in that order at one instant.
      if (push <= event) {
        if (AutoMovieEnginePhysicalDisturbanceBranches.push(scope)) break;
        continue;
      }
      if (
        scope.mode !== "single" &&
        scope.trigger !== undefined &&
        scope.t >= scope.trigger.at
      ) {
        if (AutoMovieEnginePhysicalDisturbanceBranches.trigger(scope)) break;
        continue;
      }
      if (scope.mode === "single") {
        AutoMovieEnginePhysicalDisturbanceBranches.touchdown(scope);
        continue;
      }
      if (scope.hold !== undefined) {
        AutoMovieEnginePhysicalDisturbanceBranches.exit(scope);
        continue;
      }
      AutoMovieEnginePhysicalDisturbanceBranches.end(scope);
    }
    const { t, mode, state, footstep, fallen } = scope;

    // The response's settling: the last piece's error within the tolerance of
    // its plan, from its decay.
    // A response that falls at its first push has no moving span: it holds
    // the state just after the push.
    if (pieces.length === 0)
      pieces.push({
        start: t0,
        end: Number.POSITIVE_INFINITY,
        phase: mode,
        saturated: false,
        form: { kind: "exp", start: t0, q: state.xi, r: { x: 0, z: 0 } },
        errors: [],
        c0: state.c,
      });
    const last: IPiece = pieces[pieces.length - 1]!;
    const residual: number = last.errors.reduce(
      (sum: number, error): number => sum + Math.hypot(error.b.x, error.b.z),
      0,
    );
    const settled: number =
      fallen ??
      Math.max(
        t,
        residual > tolerance
          ? last.start + Math.log(residual / tolerance) / (omega * across)
          : last.start,
      );
    if (
      fallen === undefined &&
      !branches.some((branch): boolean => branch.kind === "end")
    )
      branches.push({ kind: "end", seconds: settled });
    return AutoMovieEnginePhysicalDisturbanceFollow.span({
      pieces,
      branches,
      footstep,
      input,
      until: settled,
      feet: (seconds: number): Record<string, AutoMovieEnginePhysicalIcpPlannerTools.IFloor> =>
        Object.fromEntries(
          input.feet.map((foot: Foot): [string, AutoMovieEnginePhysicalIcpPlannerTools.IFloor] => [
            foot.bone,
            swings.some(
              (swing: ISwing): boolean =>
                swing.bone === foot.bone && swing.start < seconds,
            )
              ? AutoMovieEnginePhysicalDisturbanceFollow.swingAt(swings, foot.bone, seconds).position
              : foot.frame.origin,
          ]),
        ),
      contacts: (seconds: number): string[] => {
        let bones: string[] = contacts[0]!.bones;
        for (const contact of contacts)
          if (contact.start <= seconds) bones = contact.bones;
        return bones;
      },
      // A planted limb's outline where its endpoint stands, the weight being
      // split over the support the pivot is held on.
      outline: (bone: string, at: AutoMovieEnginePhysicalIcpPlannerTools.IFloor): AutoMovieEnginePhysicalIcpPlannerTools.IFloor[] => {
        const foot: Foot = input.feet.find(
          (f: Foot): boolean => f.bone === bone,
        )!;
        return AutoMovieEnginePhysicalDisturbanceForm.outline({ ...foot, frame: { ...foot.frame, origin: at } });
      },
    });
  }

  /** The `input` argument of `retarget`. */
  export interface IRetargetInput {
    /** Whether the requested limb has begun unloading. */
    unloading: boolean;

    /** The requested limb's own step, when it has one. */
    own?: NonNullable<IAutoMoviePhysicalBalance.IResult["step"]>;

    /** The best step over every limb. */
    best: NonNullable<IAutoMoviePhysicalBalance.IResult["step"]>;
  }

  /** The inputs of one controller substep, {@link advance}. */
  export interface IAdvanceInput {
    /** The active solver, read before this step's integration. */
    world: AutoMovieEngineXpbdWorld;

    /** The scene body's identity. */
    body: string;

    /** The body's actual provider profile. */
    profile: IAutoMoviePhysicalProfile;

    /** The body's current world segments by name. */
    segments: readonly AutoMovieEngineXpbdBody[];

    /** Shape identities by collider, the explicit floor included. */
    colliders: readonly (IAutoMovieContactReceipt["a"] | undefined)[];

    /** The completed step's surface impulses, compliant support included. */
    contacts: readonly IAutoMovieContactReceipt[];

    /** The numerical support and motor policy. */
    policy: IAutoMoviePhysicalRecoveryPolicy;

    /** The previous controller state; the caller keeps it in checkpoints. */
    state: IAutoMoviePhysicalRecoveryState;

    /** The current authored world placements by segment. */
    targets: Readonly<Record<string, IAutoMovieRigidTransform>>;

    /**
     * Endpoint world velocities by bone, metres per second, from the same
     * sampled authored poses; absent, zero.
     */
    velocities?: Readonly<Record<string, IAutoMovieVector3>>;

    /**
     * Endpoints authored motion reserves this substep: no new recovery swing
     * starts on them, though their support contacts still count.
     */
    unavailable?: readonly string[];

    /** The current film second. */
    seconds: number;

    /** The fixed step, seconds. */
    dt: number;

    /** The downward gravity's magnitude, metres per second squared. */
    gravity: number;

    /** The floor's height, metres. */
    floor: number;

    /**
     * Bounded joint motor demands by joint, which the Cartesian endpoint
     * demands accumulate into; absent, none are written.
     */
    actuation?: (IAutoMovieVector3 | undefined)[];

    /**
     * The supports already collected, with their measured load authority;
     * absent, they are collected from the contacts.
     */
    supports?: readonly IAutoMovieCollectPhysicalSupports.ISupport[];

    /**
     * The authored pose's centre of mass, velocity and acceleration, world; a
     * body's disturbance response stands in for it.
     */
    command?: AutoMovieEnginePhysicalBalanceTypes.ISenseInput["command"];

    /** Where the phases record their events and readings; absent, nowhere. */
    trace?: IAutoMovieEnginePhysicalBalanceTrace[];

    /**
     * On the substep after a stated disturbance's first push, its later
     * pushes, whose response the body prepares now.
     */
    disturbance?: IDisturbance;
  }

  /** A stated disturbance's pushes after its first. */
  export interface IDisturbance {
    /** The later pushes, in time order. */
    pushes: readonly AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanPush[];
  }

  /** The inputs of the authored handoff phase, {@link handoff}. */
  export interface IHandoffInput {
    /** The recovery's state. */
    state: Readonly<IAutoMoviePhysicalRecoveryState>;

    /** The endpoints authored motion owns this substep; absent, none. */
    unavailable?: readonly string[];

    /** The present local seconds. */
    seconds: number;

    /** Where the handoff is recorded; absent, nowhere. */
    trace?: IAutoMovieEnginePhysicalBalanceTrace[];
  }

  /** The inputs of the landing-ramp phase, {@link ramp}. */
  export interface IRampInput {
    /** The recovery's state. */
    state: Readonly<IAutoMoviePhysicalRecoveryState>;

    /** The body's readings. */
    sense: AutoMovieEnginePhysicalBalanceTypes.ISense;
  }

  /** The inputs of the stance phase, {@link stance}. */
  export interface IStanceInput {
    /** The recovery's state after the lift phase. */
    state: Readonly<IAutoMoviePhysicalRecoveryState>;

    /** The body's readings. */
    sense: AutoMovieEnginePhysicalBalanceTypes.ISense;
  }

  /**
   * A step's timing: its unloading ramp, the swing's peak acceleration, its
   * clearance and the landed foot's ramp-in.
   */
  export interface ITiming {
    /** The unloading ramp, seconds. */
    ramp: number;

    /** The swing's peak acceleration, metres per second squared. */
    acceleration: number;

    /** The clearance asked for, metres; zero lets the transfer set it. */
    height: number;

    /** The landed foot's ramp-in, seconds. */
    landing: number;
  }

  /** The stance the controller decides and swings from, world metres. */
  export interface IStance {
    /** The limbs the recovery's swing has lifted, a diagonal pair's both. */
    lifted: string[];

    /**
     * The planted limbs' support patches, a limb asked to step among them
     * until it lifts.
     */
    planted: IAutoMoviePhysicalSupportPatch[];

    /**
     * The pendulum's floor: the lowest planted support point, or the floor
     * with none.
     */
    plane: number;

    /** The pendulum's rate, radians per second. */
    omega: number;

    /**
     * The stance feet's horizontal heading as each was latched when its
     * stance began, world, not normalized; the root's when no foot stands.
     */
    heading: IAutoMovieVector3;

    /** The capture point's shift for the body's rotation. */
    spin: IAutoMovieVector3;

    /** A landed foot's bearing share while it ramps in, if one does. */
    landing?: number;

    /** The trunk's tilt from its planned attitude, radians. */
    tilt: number;

    /**
     * Whether the trunk would pass the hip strategy's range within a pendulum
     * time.
     */
    tipping: boolean;

    /** The step's timing; absent when the leg cannot accelerate its swing. */
    timing?: ITiming;

    /** The last commanded centre of pressure, if any. */
    command?: AutoMovieEnginePhysicalIcpPlannerTools.IFloor;

    /**
     * Assess a support for a step.
     *
     * @param supports The supports.
     * @param unavailable The limbs that may not step.
     * @param forced Whether a step is asked for regardless.
     * @param swing The swing's timing.
     * @param pair A diagonal pair to keep, if any.
     * @returns The assessment.
     */
    ask(
      supports: IAutoMoviePhysicalSupportPatch[],
      unavailable: readonly string[],
      forced: boolean,
      swing: IAutoMoviePhysicalBalance.IAssessInput["swing"],
      pair?: readonly [string, string],
    ): IAutoMoviePhysicalBalance.IResult;
  }

  /** What the plan phase reads of the body's readings. */
  export interface IPlanSense extends Pick<
    AutoMovieEnginePhysicalBalanceTypes.ISense,
    | "command"
    | "targets"
    | "center"
    | "velocity"
    | "gravity"
    | "floor"
    | "seconds"
  > {
    /** The profile's segments and mass. */
    profile: Pick<
      AutoMovieEnginePhysicalBalanceTypes.ISense["profile"],
      "segments" | "mass"
    >;
  }

  /** The inputs of the plan phase, {@link plan}. */
  export interface IPlanInput {
    /** The recovery's state after the ramp phase. */
    state: Readonly<IAutoMoviePhysicalRecoveryState>;

    /** The body's readings. */
    sense: IPlanSense;

    /** The stance read from that state. */
    stance: Pick<IStance, "planted" | "plane" | "tilt">;

    /** Where the plan is recorded; absent, nowhere. */
    trace?: IAutoMovieEnginePhysicalBalanceTrace[];
  }

  /** The plan phase's result. */
  export interface IPlanResult {
    /** The state after the plan. */
    state: IAutoMoviePhysicalRecoveryState;

    /** The endpoint goals the plan holds, world metres, by bone; none. */
    goals: Record<string, IAutoMovieVector3>;

    /** The stance's assessment, which the settle phase's policies read. */
    assessment: IAutoMoviePhysicalBalance.IResult;
  }

  /** The inputs of the swing phase, {@link swingPhase}. */
  export interface ISwingInput {
    /** The recovery's state after the plan phase. */
    state: Readonly<IAutoMoviePhysicalRecoveryState>;

    /** The body's readings. */
    sense: AutoMovieEnginePhysicalBalanceTypes.ISense;

    /** Where the swing is recorded; absent, nowhere. */
    trace?: IAutoMovieEnginePhysicalBalanceTrace[];
  }

  /** A drive's feed-forward: a force at a lifted limb's endpoint. */
  export interface IDrive {
    /** The limb's endpoint bone. */
    bone: string;

    /** Where the force acts, world metres. */
    point: IAutoMovieVector3;

    /** The force, world newtons. */
    force: IAutoMovieVector3;
  }

  /** The swing phase's result. */
  export interface ISwingResult {
    /** The state after the swing phase. */
    state: IAutoMoviePhysicalRecoveryState;

    /** Each lifted limb's endpoint goal, world metres, by bone. */
    goals: Record<string, IAutoMovieVector3>;

    /** The drives to apply, in the swings' order. */
    drives: IDrive[];

    /** The swing's path as its drive takes it; absent while no limb swings. */
    path?: IAutoMovieAdvancePhysicalBalance.IResultSwing;
  }

  /** The inputs of the settle phase, {@link settle}. */
  export interface ISettleInput {
    /** The recovery's state after the swing phase. */
    state: Readonly<IAutoMoviePhysicalRecoveryState>;

    /** The body's readings. */
    sense: AutoMovieEnginePhysicalBalanceTypes.ISense;

    /** The goals the plan and swing phases set, world metres, by bone. */
    goals: Readonly<Record<string, IAutoMovieVector3>>;

    /** The stance's assessment. */
    assessment: IAutoMoviePhysicalBalance.IResult;
  }

  /** The settle phase's result. */
  export interface ISettleResult {
    /** The state after the settle phase. */
    state: IAutoMoviePhysicalRecoveryState;

    /** Every endpoint goal, world metres, by bone. */
    goals: Record<string, IAutoMovieVector3>;

    /** The root's tracking strength in [0, 1]. */
    rootStrength: number;

    /** The bracing policy's horizontal root-target shift, world metres. */
    rootShift?: IAutoMovieVector3;
  }

  /**
   * One capture-point assessment's shared state: the readings asked about,
   * the capture point, the support's centroid and the capture point's
   * direction from it, and the swing's timing.
   */
  export interface IAssessment {
    /** The readings and limits assessed. */
    input: IAutoMoviePhysicalBalance.IAssessInput;

    /** The pendulum's rate, per second. */
    omega: number;

    /** The capture point, on the floor. */
    capturePoint: IAutoMovieVector3;

    /** The margin the stance holds its centre of pressure inside, metres. */
    inset: number;

    /** The assessment before any step is chosen. */
    result: IAutoMoviePhysicalBalance.IResult;

    /** The supports' centroid. */
    centroid: IAutoMovieVector3;

    /** The capture point's horizontal offset from the centroid. */
    direction: IAutoMovieVector3;

    /** The offset's squared length. */
    denominator: number;

    /** The swing's timing, when its bounds are valid. */
    timing: IAutoMoviePhysicalBalance.IAssessInput["swing"];

    /** What a swing under way has spent, seconds. */
    spent: number;
  }
}

/*
 * A body's disturbance response's inputs from the state just after its first
 * push: the centre of mass and its velocity, the pendulum's rate the plan holds
 * (`physicalBalancePlan.omega`), the planted limbs as the planner reads them
 * (`AutoMovieEnginePhysicalSupportSole.foot`, each on its side), the authored capture point
 * and rate (`physicalAuthoredCapture`), the later pushes and the policy's step
 * range and reaction time.
 */
function disturbance(
  state: IAutoMoviePhysicalRecoveryState,
  sense: AutoMovieEnginePhysicalBalanceTypes.ISense,
  stated: AutoMovieEnginePhysicalBalance.IDisturbance,
): NonNullable<IAutoMoviePhysicalRecoveryState["span"]> {
  const omega: number = state.omega ?? AutoMovieEnginePhysicalBalance.planOmega(sense, state);
  const authored: physicalAuthoredCapture.IDesired = physicalAuthoredCapture(
    sense,
    state,
    omega,
  );
  return {
    seconds: sense.seconds,
    center: { ...sense.center },
    velocity: { ...sense.velocity },
    omega,
    mass: sense.profile.mass,
    gravity: sense.gravity,
    feet: sense.limbs.map(
      (
        limb: AutoMovieEnginePhysicalBalanceTypes.ILimb,
      ): AutoMovieEnginePhysicalSupportSole.IFoot =>
        AutoMovieEnginePhysicalSupportSole.foot(
          sense,
          state,
          limb.bone,
          AutoMovieEnginePhysicalSupportSole.side(sense, limb.bone),
        ),
    ),
    authored: {
      position: { ...authored.position },
      velocity: { ...authored.velocity },
    },
    pushes: stated.pushes.map(
      (
        push: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanPush,
      ) => ({
        seconds: push.seconds,
        velocity: { ...push.velocity },
      }),
    ),
    maximumStep: sense.policy.maximumStep,
    ...(sense.policy.reactionSeconds !== undefined
      ? { reactionSeconds: sense.policy.reactionSeconds }
      : {}),
    floor: sense.floor,
  };
}

/*
 * Make the caller's state the phases' result. The caller keeps one state object
 * across substeps and checkpoints, and the result shares it
 * (`IAutoMovieAdvancePhysicalBalance`), while each phase returns a new state
 * and never writes its input; the state's keys are replaced by the result's.
 */
function adopt(
  target: IAutoMoviePhysicalRecoveryState,
  next: IAutoMoviePhysicalRecoveryState,
): void {
  if (target === next) return;
  for (const key of Object.keys(target))
    if (!Object.hasOwn(next, key)) Reflect.deleteProperty(target, key);
  Object.assign(target, next);
}

interface IAdvancePhysicalBalanceTrace {
  trace?: IAutoMovieEnginePhysicalBalanceTrace[];
}

/*
 * The centre of pressure on the support's hull shrunk by the safe distance, as
 * rows on dCoP offset by the feed-forward: A (dCoP + o) <= b, so A dCoP <= b -
 * A o (`formulateCoPConstraint` l.660-669, `ConstraintToConvexRegion`
 * l.167-172, `addCoPLocationConstraint` l.643-658). An empty support adds none
 * (l.567-568, l.179-198).
 */
function copRows(
  input: AutoMovieEnginePhysicalBalanceTypes.IIcpControllerQpInput,
): AutoMovieEnginePhysics.ISolveDenseActiveSetRow[] {
  const hull: AutoMovieEnginePhysicalPlanarPolygon.IPoint[] = AutoMovieEnginePhysicalPlanarPolygon.hull(input.support);
  if (hull.length === 0) return [];
  return AutoMovieEnginePhysicalPlanarPolygon.rows(AutoMovieEnginePhysicalPlanarPolygon.shrink(hull, input.safeDistance)).map(
    (row: {
      a: [number, number];
      b: number;
    }): AutoMovieEnginePhysics.ISolveDenseActiveSetRow => ({
      a: [row.a[0], row.a[1], 0, 0],
      b:
        row.b -
        row.a[0] * input.feedForwardCop.x -
        row.a[1] * input.feedForwardCop.y,
    }),
  );
}

/*
 * The total feedback's magnitude bound (l.777-811;
 * `calculateMaxFeedbackMagnitudeConstraint` l.29-36, l.46-131): T (dCoP + dCMP)
 * within [-max, max] per axis. A row with an infinite bound holds for every x
 * and is left out, which leaves the minimizer unchanged.
 */
function magnitudeRows(
  maximum: AutoMovieEnginePhysicalBalanceTypes.IIcpControllerQpInput["maximum"],
): AutoMovieEnginePhysics.ISolveDenseActiveSetRow[] {
  const x: number = Math.abs(maximum.x);
  const y: number = Math.abs(maximum.y);
  if (x === Infinity && y === Infinity) return [];
  const t: AutoMovieEnginePhysicalBalanceTypes.IIcpControllerQpMatrix =
    maximum.transform;
  return [
    { a: [t[0][0], t[0][1], t[0][0], t[0][1]], b: x },
    { a: [t[1][0], t[1][1], t[1][0], t[1][1]], b: y },
    { a: [-t[0][0], -t[0][1], -t[0][0], -t[0][1]], b: x },
    { a: [-t[1][0], -t[1][1], -t[1][0], -t[1][1]], b: y },
  ].filter(
    (row: AutoMovieEnginePhysics.ISolveDenseActiveSetRow): boolean =>
      row.b !== Infinity,
  );
}

/*
 * The total feedback's rate bound (l.816-851;
 * `calculateMaxFeedbackRateConstraint` l.142-176): dCoP + dCMP within the
 * previous total plus or minus dt times the rate, per axis.
 */
function rateRows(
  rate: AutoMovieEnginePhysicalBalanceTypes.IIcpControllerQpInput["rate"],
  total: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
): AutoMovieEnginePhysics.ISolveDenseActiveSetRow[] {
  if (rate.limit === Infinity) return [];
  const step: number = rate.dt * rate.limit;
  return [
    { a: [1, 0, 1, 0], b: total.x + step },
    { a: [0, 1, 0, 1], b: total.y + step },
    { a: [-1, 0, -1, 0], b: -(total.x - step) },
    { a: [0, -1, 0, -1], b: -(total.y - step) },
  ];
}

/*
 * A scalar times the 2 x 2 identity (`MatrixTools.setDiagonal`).
 */
function diagonal(
  value: number,
): AutoMovieEnginePhysicalBalanceTypes.IIcpControllerQpMatrix {
  return [
    [value, 0],
    [0, value],
  ];
}

/*
 * A 2 x 2 block added into the 4 x 4 matrix at a row and column.
 */
function addBlock(
  target: number[][],
  row: number,
  column: number,
  block: AutoMovieEnginePhysicalBalanceTypes.IIcpControllerQpMatrix,
): void {
  for (let i: number = 0; i < 2; i++)
    for (let j: number = 0; j < 2; j++)
      target[row + i]![column + j]! += block[i]![j]!;
}

/*
 * (x - o)^T w (x - o) on the variable pair at an index (`computeQuadraticTask`
 * l.182-192): w on the block's diagonal, w o into the linear term.
 */
function quadraticTask(
  h: number[][],
  g: number[],
  index: number,
  weight: number,
  objective: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
): void {
  addBlock(h, index, index, diagonal(weight));
  g[index]! += weight * objective.x;
  g[index + 1]! += weight * objective.y;
}

/*
 * A task input's terms added to the program (`submitDynamicsTask` l.271-280).
 */
function submit(
  h: number[][],
  g: number[],
  taskH: readonly (readonly number[])[],
  taskG: readonly number[],
): void {
  for (let i: number = 0; i < 4; i++) {
    g[i]! += taskG[i]!;
    for (let j: number = 0; j < 4; j++) h[i]![j]! += taskH[i]![j]!;
  }
}

/*
 * A planted foot.
 */
type Foot = AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot;

/*
 * One closed-form piece of the response.
 */
type IPiece = AutoMovieEnginePhysicalDisturbanceForm.IPiece;

/*
 * One swing foot's cubic.
 */
type ISwing = AutoMovieEnginePhysicalDisturbanceFollow.ISwing;
