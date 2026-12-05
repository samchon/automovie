import type {
  IAutoMovieAdvancePhysicalBalance,
  IAutoMovieCollectPhysicalSupports,
  IAutoMovieContactReceipt,
  IAutoMovieFootfallPattern,
  IAutoMoviePhysicalBalance,
  IAutoMoviePhysicalBalanceBracing,
  IAutoMoviePhysicalBalanceExhaustion,
  IAutoMoviePhysicalBalanceReference,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalRecoveryPolicy,
  IAutoMoviePhysicalRecoveryState,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalSupportPatch,
  IAutoMoviePhysicalTargetInterval,
  IAutoMoviePlanPhysicalBalanceTargets,
  IAutoMoviePlanPhysicalFloorSupportTargets,
  IAutoMoviePlanPhysicalSupportTargets,
  IAutoMovieRigidTransform,
  IAutoMovieSamplePhysicalTarget,
  IAutoMovieStepPlanner,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import { AutoMovieEngineMatrix2 } from "../math/AutoMovieEngineMatrix2";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import type { AutoMovieEnginePhysicalBalanceTypes } from "./AutoMovieEnginePhysicalBalanceTypes";
import { AutoMovieEnginePhysicalDisturbanceBranches } from "./AutoMovieEnginePhysicalDisturbanceBranches";
import { AutoMovieEnginePhysicalDisturbanceFollow } from "./AutoMovieEnginePhysicalDisturbanceFollow";
import { AutoMovieEnginePhysicalDisturbanceResponse } from "./AutoMovieEnginePhysicalDisturbanceResponse";
import type { AutoMovieEnginePhysicalIcpPlannerTools } from "./AutoMovieEnginePhysicalIcpPlannerTools";
import { AutoMovieEnginePhysicalPlanarPolygon } from "./AutoMovieEnginePhysicalPlanarPolygon";
import { AutoMovieEnginePhysicalStanceBalance } from "./AutoMovieEnginePhysicalStanceBalance";
import { AutoMovieEnginePhysicalStanceSeat } from "./AutoMovieEnginePhysicalStanceSeat";
import { AutoMovieEnginePhysicalStanceSupport } from "./AutoMovieEnginePhysicalStanceSupport";
import { AutoMovieEnginePhysicalSupportCollector } from "./AutoMovieEnginePhysicalSupportCollector";
import { AutoMovieEnginePhysicalSupportSole } from "./AutoMovieEnginePhysicalSupportSole";
import { AutoMovieEnginePhysicalSwingReference } from "./AutoMovieEnginePhysicalSwingReference";
import { AutoMovieEnginePhysicalTargetInterval } from "./AutoMovieEnginePhysicalTargetInterval";
import { AutoMovieEnginePhysicalTracking } from "./AutoMovieEnginePhysicalTracking";
import { AutoMovieEnginePhysics } from "./AutoMovieEnginePhysics";
import type { AutoMovieEngineXpbdBody } from "./AutoMovieEngineXpbdBody";
import { type AutoMovieEngineXpbdWorld } from "./AutoMovieEngineXpbdWorld";
import type { IAutoMovieEnginePhysicalBalanceTrace } from "./IAutoMovieEnginePhysicalBalanceTrace";
import type { IAuthoredCaptureDesired } from "../internal/physical-balance/IAuthoredCaptureDesired";
import { preparePhysicalAuthoredCapture } from "../internal/physical-balance/preparePhysicalAuthoredCapture";
import { preparePhysicalAuthoredCenter } from "../internal/physical-balance/preparePhysicalAuthoredCenter";
import type { IPhysicalBalanceStepCandidate } from "../internal/physical-balance/IPhysicalBalanceStepCandidate";
import type { IPhysicalBalanceStepPair } from "../internal/physical-balance/IPhysicalBalanceStepPair";
import { PHYSICAL_BALANCE_CLEARANCE } from "../internal/physical-balance/PHYSICAL_BALANCE_CLEARANCE";
import { PHYSICAL_BALANCE_MINIMUM_JERK } from "../internal/physical-balance/PHYSICAL_BALANCE_MINIMUM_JERK";
import { PHYSICAL_BALANCE_MINIMUM_SWING } from "../internal/physical-balance/PHYSICAL_BALANCE_MINIMUM_SWING";
import { preparePhysicalBalancePairResult } from "../internal/physical-balance/preparePhysicalBalancePairResult";
import { preparePhysicalBalanceStanceImplementation } from "../internal/physical-balance/preparePhysicalBalanceStanceImplementation";
import { preparePhysicalBalanceStepCandidate } from "../internal/physical-balance/preparePhysicalBalanceStepCandidate";
import { preparePhysicalBalanceStepPair } from "../internal/physical-balance/preparePhysicalBalanceStepPair";



import { physicalSegmentIndex } from "../internal/physical-geometry/physicalSegmentIndex";
import { preparePhysicalBalancePlanImplementation } from "../internal/physical-balance/preparePhysicalBalancePlanImplementation";
import { preparePhysicalBalanceSettleImplementation } from "../internal/physical-balance/preparePhysicalBalanceSettleImplementation";
import { preparePhysicalBalanceSwingImplementation } from "../internal/physical-balance/preparePhysicalBalanceSwingImplementation";
import { collectPhysicalSupportColliders } from "../internal/physical-balance/collectPhysicalSupportColliders";
import { preparePhysicalSupportFootprint } from "../internal/physical-balance/preparePhysicalSupportFootprint";
import { preparePhysicalSupportGrounded } from "../internal/physical-balance/preparePhysicalSupportGrounded";
import { readNativePhysicalSupportPose } from "../internal/physical-balance/readNativePhysicalSupportPose";
import { readPhysicalColliderCorners } from "../internal/physical-balance/readPhysicalColliderCorners";
import { preparePhysicalTargetSampler } from "../internal/physical-contact-targets/preparePhysicalTargetSampler";

/**
 * Linear-inverted-pendulum capture-point balance over an arbitrary support
 * polygon (Pratt et al., 2006). It predicts horizontal recovery only; solved
 * contacts and the subsequent simulation decide whether a step actually lands.
 * Every body's plan assesses with it on the hull of its planted contacts
 * (`AutoMovieEnginePhysicalBalance.preparePlan`), whatever their number.
 */
export namespace AutoMovieEnginePhysicalBalance {
  /**
   * The peak acceleration of a minimum-jerk transfer of unit distance in unit
   * time: 10 sqrt(3) / 3 (Flash and Hogan 1985). A swing over d in T peaks at
   * MINIMUM_JERK d / T^2.
   */
  export const MINIMUM_JERK: number = PHYSICAL_BALANCE_MINIMUM_JERK;

  /**
   * The peak vertical acceleration of a swing's clearance h 16 (p (1 - p))^2 of
   * unit height in unit time, at lift-off and touchdown
   * (`samplePhysicalRecoveryGoal`): a clearance h in T peaks at CLEARANCE h /
   * T^2.
   */
  export const CLEARANCE: number = PHYSICAL_BALANCE_CLEARANCE;

  /** The shortest swing, seconds (Khadiv et al. 2017, Section V). */
  export const MINIMUM_SWING: number = PHYSICAL_BALANCE_MINIMUM_SWING;

  /**
   * The balance controller's plan phase
   * (`AutoMovieEnginePhysicalBalance.prepareAdvance`), one for every body whatever its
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
   *   (`preparePhysicalAuthoredCapture`), the authored motion playing the planner's
   *   role, which the root's capture-point controller tracks
   *   (`AutoMovieEnginePhysicalBipedPressure`).
   * - The assessment is the capture point against the planted contacts' hull
   *   (`AutoMovieEnginePhysicalSupportSpanContacts.hull`).
   *
   * @param profile The body's fixed mass and segments.
   * @param trace The trace to record into, if any.
   * @returns The reader of the plan, from the recovery's state after the ramp
   *   phase, the body's readings and the stance read from that state: the state
   *   after the plan, a new one; no held goals; and the assessment the settle
   *   phase reads. The input is never written.
   */
  export function preparePlan(
    profile: IPlanSense["profile"],
    trace: IPlanInput["trace"],
  ): (input: Omit<IPlanInput, "trace">) => IPlanResult {
    return preparePhysicalBalancePlanImplementation(profile, trace);
  }

  /**
   * The pendulum's rate, IHMC's omega0: sqrt(g / z0), z0 the authored centre of
   * mass's height over the floor (`preparePhysicalAuthoredCenter`).
   *
   * @param profile The body's segments and mass.
   * @returns The reader of the rate, per second, from the body's readings and
   *   the recovery's state.
   */
  export function preparePlanOmega(
    profile: AutoMovieEnginePhysicalBalance.IPlanSense["profile"],
  ): (
    sense: AutoMovieEnginePhysicalBalance.IPlanSense,
    state: Readonly<IAutoMoviePhysicalRecoveryState>,
  ) => number {
    /*
     * The pendulum's rate, IHMC's omega0: sqrt(g / z0), z0 the authored centre of
     * mass's height over the floor (`preparePhysicalAuthoredCenter`).
     * Parameter profile: The body's segments and mass.
     * Returns: The reader of the rate, per second.
     */
    const centerOf: ReturnType<typeof preparePhysicalAuthoredCenter> =
      preparePhysicalAuthoredCenter(profile);
    return (
      sense: AutoMovieEnginePhysicalBalance.IPlanSense,
      state: Readonly<IAutoMoviePhysicalRecoveryState>,
    ): number =>
      Math.sqrt(
        sense.gravity / Math.max(1e-6, centerOf(sense, state).y - sense.floor),
      );
  }

  /**
   * The balance controller's settle phase
   * (`AutoMovieEnginePhysicalBalance.prepareAdvance`): the endpoint goals of the limbs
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
   * @param fixed The body's policy.
   * @returns The reader, from the recovery's state after the swing phase, the
   *   body's readings, the goals the plan and swing phases set and the stance's
   *   assessment, of the state with its loss timer advanced, a new one; every
   *   goal, those given first; and the root's strength and bracing shift. The
   *   input is never written.
   */
  export function prepareSettle(
    fixed: Pick<AutoMovieEnginePhysicalBalanceTypes.ISense, "policy">,
  ): (input: ISettleInput) => ISettleResult {
    return preparePhysicalBalanceSettleImplementation(fixed);
  }

  /**
   * The stance the balance controller decides and swings from this substep
   * (`AutoMovieEnginePhysicalBalance.prepareAdvance`), read once the steps that lift
   * have lifted and shared by the plan and swing phases: the supports planted,
   * the pendulum's floor and rate, the capture point's shift for the body's
   * rotation, a landed foot's ramping share, the trunk's tilt and whether it
   * asks for a step, the stance feet's heading, the step's timing, and the
   * assessment the step choices ask of
   * `AutoMovieEnginePhysicalBalance.prepareAssess`.
   *
   * Support is what the controller has planted, not what touches this step:
   * every planted limb, a limb asked to step among them until it lifts, bounds
   * where the centre of pressure can return by its own outline, whether or not
   * a tipping body has lifted it for a moment, so the classification does not
   * flicker with momentary contact.
   *
   * @param fixed The body's limbs, their masses, its policy and gravity's
   *   magnitude.
   * @returns The reader of the stance, from the recovery's state after the lift
   *   phase and the body's readings; nothing is written.
   */
  export function prepareStance(
    fixed: Pick<
      AutoMovieEnginePhysicalBalanceTypes.ISense,
      "profile" | "limbs" | "legMass" | "policy" | "gravity"
    >,
  ): (input: IStanceInput) => IStance {
    return preparePhysicalBalanceStanceImplementation(
      fixed,
    );
  }

  /**
   * The balance controller's swing phase
   * (`AutoMovieEnginePhysicalBalance.prepareAdvance`): each lifted limb's path sampled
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
   * @param fixed The body's profile, segments, limbs and policy and gravity's
   *   magnitude.
   * @returns The reader, from the recovery's state after the plan phase, the
   *   body's readings and the trace to record into, if any, of the state, the
   *   input itself; each lifted limb's endpoint goal; the drives to apply, in
   *   the swings' order; and the path the joints' reference fits
   *   (`trackPhysicalBalanceTargets`), the first swing's and a second's as
   *   `pair`. The input is never written.
   */
  export function prepareSwingPhase(
    fixed: Pick<
      AutoMovieEnginePhysicalBalanceTypes.ISense,
      "profile" | "segments" | "limbs" | "policy" | "gravity"
    >,
  ): (input: ISwingInput) => ISwingResult {
    return preparePhysicalBalanceSwingImplementation(fixed);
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
   * (`AutoMovieEnginePhysicalBalance.prepareHandoff`), the stance feet's seating
   * (`AutoMovieEnginePhysicalBalance.prepareRamp`), the stance
   * (`AutoMovieEnginePhysicalBalance.prepareStance`), the plan
   * (`AutoMovieEnginePhysicalBalance.preparePlan`), the swing
   * (`AutoMovieEnginePhysicalBalance.prepareSwingPhase`) and settling
   * (`AutoMovieEnginePhysicalBalance.prepareSettle`). The swing's drives are applied
   * here, and the caller keeps the last phase's state.
   *
   * One machine serves every body whatever its contacts: the plan balances on
   * the planted contacts' hull, and a step out of a fall is the disturbance's
   * prepared response (`preparePhysicalDisturbanceSpan`), its inputs recorded
   * here on the substep after a stated push.
   */
  export function prepareAdvance(
    fixed: Pick<
      AutoMovieEnginePhysicalBalance.IAdvanceInput,
      | "world"
      | "body"
      | "profile"
      | "segments"
      | "colliders"
      | "policy"
      | "dt"
      | "gravity"
      | "floor"
      | "trace"
    >,
  ): (
    moment: Omit<
      AutoMovieEnginePhysicalBalance.IAdvanceInput,
      | "world"
      | "body"
      | "profile"
      | "segments"
      | "colliders"
      | "policy"
      | "dt"
      | "gravity"
      | "floor"
      | "trace"
    >,
  ) => IAdvanceResult {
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
     * (`physicalBalanceRamp`), the stance (`preparePhysicalBalanceStanceImplementation`), the plan
     * (`physicalBalancePlan`), the swing (`physicalBalanceSwing`) and settling
     * (`physicalBalanceSettle`). The swing's drives are applied here, and the
     * caller keeps the last phase's state.
     *
     * One machine serves every body whatever its contacts: the plan balances on the
     * planted contacts' hull, and a step out of a fall is the disturbance's
     * prepared response (`preparePhysicalDisturbanceSpan`), its inputs recorded
     * here on the substep after a stated push.
     */
    const { world, body, profile, segments, colliders, policy, dt, gravity } =
      fixed;
    const collect: ReturnType<
      typeof AutoMovieEnginePhysicalSupportCollector.prepareCollect
    > = AutoMovieEnginePhysicalSupportCollector.prepareCollect({
      world,
      body,
      profile,
      pattern: policy.pattern,
      segments,
      colliders,
      dt,
    });
    const { limbs, legMass, read }: IPreparedSense =
      AutoMovieEnginePhysicalBalance.prepareSense({
        profile,
        segments,
        policy,
        dt,
        gravity,
        floor: fixed.floor,
      });
    const trace: IAdvancePhysicalBalanceTrace = fixed.trace
      ? { trace: fixed.trace }
      : {};
    const handoffOf: ReturnType<typeof prepareHandoff> = prepareHandoff(
      fixed.trace,
    );
    const disturbanceOf: ReturnType<typeof prepareDisturbance> =
      prepareDisturbance(profile, limbs);
    const stepsOf: ReturnType<typeof prepareSteps> = prepareSteps(limbs);
    const rampOf: ReturnType<typeof prepareRamp> = prepareRamp({
      limbs,
      weight: profile.mass * gravity,
      dt,
    });
    const stanceOf: ReturnType<typeof prepareStance> = prepareStance({
      profile,
      limbs,
      legMass,
      policy,
      gravity,
    });
    const planOf: ReturnType<typeof preparePlan> = preparePlan(
      profile,
      fixed.trace,
    );
    const swingOf: ReturnType<typeof prepareSwingPhase> = prepareSwingPhase({
      profile,
      segments,
      limbs,
      policy,
      gravity,
    });
    const settleOf: ReturnType<typeof prepareSettle> = prepareSettle({
      policy,
    });
    const rigids: AutoMovieEngineXpbdBody[] = limbs.map(
      (
        limb: AutoMovieEnginePhysicalBalanceTypes.ILimb,
      ): AutoMovieEngineXpbdBody =>
        segments[physicalSegmentIndex(profile, limb.bone)]!,
    );
    const accumulates: ReturnType<
      typeof AutoMovieEnginePhysics.prepareAccumulatePhysicalMotorTorques
    >[] = limbs.map((limb: AutoMovieEnginePhysicalBalanceTypes.ILimb) =>
      AutoMovieEnginePhysics.prepareAccumulatePhysicalMotorTorques({
        profile,
        chain: limb.chain,
        carrier: limb.bone,
      }),
    );
    return (
      input: Omit<
        AutoMovieEnginePhysicalBalance.IAdvanceInput,
        | "world"
        | "body"
        | "profile"
        | "segments"
        | "colliders"
        | "policy"
        | "dt"
        | "gravity"
        | "floor"
        | "trace"
      >,
    ): IAdvanceResult => {
      const t: number = input.time;
      const supports: readonly IAutoMovieCollectPhysicalSupports.ISupport[] =
      input.supports ?? collect(input.contacts, t);
      const sense: AutoMovieEnginePhysicalBalanceTypes.ISense = read({
        targets: input.targets,
        ...(input.velocities ? { velocities: input.velocities } : {}),
        ...(input.unavailable ? { unavailable: input.unavailable } : {}),
        time: t,
        supports,
        ...(input.command ? { command: input.command } : {}),
      });
      const handoff: IAutoMoviePhysicalRecoveryState = handoffOf({
        state: input.state,
        ...(input.unavailable ? { unavailable: input.unavailable } : {}),
        time: t,
      });

    // A stated disturbance's first push: the body's response prepared once from
    // the state just after it, its inputs recorded for a resume
    // (`preparePhysicalDisturbanceSpan`); the caller plays it.
      const handed: IAutoMoviePhysicalRecoveryState = input.disturbance
        ? { ...handoff, span: disturbanceOf(handoff, sense, input.disturbance) }
        : handoff;

    // The steps under way, each with its limb's place, for every phase after.
      const steps: ILimbStep[] = stepsOf(handed);
      const seated: IAutoMoviePhysicalRecoveryState = rampOf({
        state: handed,
        sense,
        steps,
      });
      const stance: AutoMovieEnginePhysicalBalance.IStance = stanceOf({
        state: seated,
        sense,
      });
      const plan: AutoMovieEnginePhysicalBalance.IPlanResult = planOf({
        state: seated,
        sense,
        stance,
      });
      const swing: AutoMovieEnginePhysicalBalance.ISwingResult = swingOf({
        state: plan.state,
        sense,
        steps,
        ...trace,
      });

    // Keep recovery forces on the declared actuator path, including internal
    // actuation.
      let actuation: IAdvanceResult["actuation"] = input.actuation;
      for (const drive of swing.drives)
      if (actuation)
        actuation = accumulates[drive.limb]!({
          segments,
          point: drive.point,
          force: drive.force,
          torque: { x: 0, y: 0, z: 0 },
          reverse: false,
          torques: actuation,
        });
      else rigids[drive.limb]!.addForceAtPoint(drive.force, drive.point);
      const settled: AutoMovieEnginePhysicalBalance.ISettleResult = settleOf({
        state: swing.state,
        sense,
        goals: { ...plan.goals, ...swing.goals },
        assessment: plan.assessment,
      });
      return {
        rootStrength: settled.rootStrength,
        ...(settled.rootShift ? { rootShift: settled.rootShift } : {}),
        state: settled.state,
        goals: settled.goals,
        ...(swing.path ? { swing: swing.path } : {}),
        ...(actuation ? { actuation } : {}),
      };
    };
  }

  /**
   * The balance controller's handoff phase
   * (`AutoMovieEnginePhysicalBalance.prepareAdvance`): authored motion taking
   * endpoints back. A step under way on an endpoint the authored motion now
   * owns cancels every step under way, counted neither as a landing nor as a
   * fall; an endpoint's retained landing offset is handed back to the authored
   * motion and the handoff recorded.
   *
   * @param trace The trace to record into, if any.
   * @returns The reader, from the recovery's state, the endpoints authored
   *   motion owns this substep and the present time, of the state after the
   *   handoff, a new one, or the input itself when nothing is handed back; the
   *   input is never written.
   */
  export function prepareHandoff(
    trace: AutoMovieEnginePhysicalBalance.IHandoffInput["trace"],
  ): (
    input: Omit<AutoMovieEnginePhysicalBalance.IHandoffInput, "trace">,
  ) => IAutoMoviePhysicalRecoveryState {
    /*
     * The balance controller's handoff phase (`advancePhysicalBalance`): authored
     * motion taking endpoints back. A step under way on an endpoint the authored
     * motion now owns cancels every step under way, counted neither as a landing
     * nor as a fall; an endpoint's retained landing offset is handed back to the
     * authored motion and the handoff recorded.
     * Parameter trace: The trace to record into, if any.
     * Returns: The reader of the state after the handoff, a new one, or the input
     * itself when nothing is handed back; the input is never written.
     */
    return (
      input: Omit<AutoMovieEnginePhysicalBalance.IHandoffInput, "trace">,
    ): IAutoMoviePhysicalRecoveryState => {
      let state: IAutoMoviePhysicalRecoveryState = input.state;
      const owned: IAutoMovieStepPlanner.IStep[] = AutoMovieEnginePhysics.physicalRecoverySwing(
        state,
      );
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
              time: input.time,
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
        trace?.push({
          kind: "cancelled",
          seconds: input.time,
          bones: owned.map(
            (step: IAutoMovieStepPlanner.IStep): string => step.bone,
          ),
        });
      }
      for (const bone of input.unavailable ?? [])
      if (Object.hasOwn(state.offsets, bone)) {
        const offsets: Record<string, IAutoMovieVector3> = Object.assign(
          Object.create(null),
          state.offsets,
        );
        delete offsets[bone];
        state = {
          ...state,
          offsets,
          handoffs: [...(state.handoffs ?? []), { bone, time: input.time }],
          revision: (state.revision ?? 0) + 1,
        };
      }
      return state;
    };
  }

  /**
   * The balance controller's landing-ramp phase
   * (`AutoMovieEnginePhysicalBalance.prepareAdvance`): each stance foot's seating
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
   * @param fixed The body's limbs and weight and the substep.
   * @returns The reader, from the recovery's state and the body's readings, of
   *   the state with every limb not asked to step seated, a new one, or the
   *   input itself when every limb is asked to step; the input is never
   *   written.
   */
  export function prepareRamp(
    fixed: Pick<
      AutoMovieEnginePhysicalBalanceTypes.ISense,
      "limbs" | "weight" | "dt"
    >,
  ): (
    input: AutoMovieEnginePhysicalBalance.IRampInput,
  ) => IAutoMoviePhysicalRecoveryState {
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
     * Parameter fixed: The body's limbs and weight and the substep.
     * Returns: The reader of the state with every limb not asked to step seated, a
     * new one, or the input itself when every limb is asked to step; the input is
     * never written.
     */
    const share: number = fixed.weight / fixed.limbs.length;
    const seat: ReturnType<
      typeof AutoMovieEnginePhysicalStanceSeat.prepareAdvance
    > = AutoMovieEnginePhysicalStanceSeat.prepareAdvance({
      weight: fixed.weight,
      dt: fixed.dt,
    });
    const bones: string[] = fixed.limbs.map(
      ({ bone }: AutoMovieEnginePhysicalBalanceTypes.ILimb): string => bone,
    );
    return (
      input: AutoMovieEnginePhysicalBalance.IRampInput,
    ): IAutoMoviePhysicalRecoveryState => {
      const { state, sense, steps } = input;
      const first: boolean = state.seating === undefined;
      let seating: IAutoMoviePhysicalRecoveryState["seating"] = state.seating;
      for (const [place, bone] of bones.entries()) {
        if (steps.some(({ limb }: ILimbStep): boolean => limb === place)) continue;
        const spread: number = sense.spread(place);
        const existing: AutoMovieEnginePhysicalStanceSeat.ISeat | undefined =
        seating !== undefined && Object.hasOwn(seating, bone)
          ? seating[bone]
          : undefined;
        const advanced: AutoMovieEnginePhysicalStanceSeat.IResult = seat({
        seat: existing ?? {
          seated: first,
          start: sense.time,
          bearing: first ? 1 : 0,
          flat: first ? 1 : 0,
          load: first ? share : 0,
          entry: first ? 1 : 0,
          relief: spread,
          anchor: sense.latch(place),
        },
        spread,
        load: sense.load(place),
        grounded: sense.grounded(place),
        touching: sense.touching(place),
        t: sense.time,
      });
        if (seating === state.seating)
        seating = Object.assign(Object.create(null), seating);
        seating![bone] = advanced.entered
        ? { ...advanced.seat, anchor: sense.latch(place) }
        : advanced.seat;
      }
      return seating === state.seating ? state : { ...state, seating };
    };
  }

  /**
   * The steps a recovery has under way, each with the place of the limb its
   * endpoint names: the one scan of the endpoints, made where the state enters
   * the substep's phases.
   *
   * @param limbs The body's limbs.
   * @returns The reader, from the recovery's state, of its steps, the swing's
   *   first.
   */
  export function prepareSteps(
    limbs: readonly AutoMovieEnginePhysicalBalanceTypes.ILimb[],
  ): (state: Readonly<IAutoMoviePhysicalRecoveryState>) => ILimbStep[] {
    const places: Record<string, number | undefined> = Object.create(null);
    limbs.forEach(({ bone }, index): void => {
      places[bone] ??= index;
    });
    return (state: Readonly<IAutoMoviePhysicalRecoveryState>): ILimbStep[] =>
      AutoMovieEnginePhysics.physicalRecoverySwing(state).map(
        (step: IAutoMovieStepPlanner.IStep): ILimbStep => ({
          limb: places[step.bone] ?? -1,
          step,
        }),
      );
  }

  /** A step under way and its limb. */
  export interface ILimbStep {
    /** The limb's place in the readings' limbs; -1 for none of them. */
    limb: number;

    /** The step. */
    step: IAutoMovieStepPlanner.IStep;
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
      PHYSICAL_BALANCE_MINIMUM_SWING,
      Math.sqrt(
        Math.max(PHYSICAL_BALANCE_MINIMUM_JERK * distance, PHYSICAL_BALANCE_CLEARANCE * height) / acceleration,
      ),
    );
  }

  /**
   * How far a point lies outside a convex floor polygon, metres: zero inside,
   * else its distance to the nearest edge; a polygon of fewer than three
   * vertices has no inside.
   *
   * @param polygon The convex polygon, world metres.
   * @returns The reader of how far a point lies outside it.
   */
  export function prepareExcess(
    polygon: readonly IAutoMovieVector3[],
  ): (point: IAutoMovieVector3) => number {
    const edges: IFloorEdge[] = prepareFloorEdges(polygon);
    return (point: IAutoMovieVector3): number => {
      let inside: boolean = edges.length >= 3;
      let outside: number = Infinity;
      for (const { a, dx, dz, denominator } of edges) {
        const u: number =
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
          Math.hypot(point.x - a.x - dx * u, point.z - a.z - dz * u),
        );
        if (dx * (point.z - a.z) - dz * (point.x - a.x) < 0) inside = false;
      }
      return inside ? 0 : outside;
    };
  }

  /**
   * The outline the stance holds its centre of pressure inside: the support
   * shrunk by the inset (Koolen et al., Corollary 3).
   *
   * @param scope The assessment, whose inset is read.
   * @returns The reader of a support's outline shrunk by it.
   */
  export function prepareHeld(
    scope: Pick<AutoMovieEnginePhysicalBalance.IAssessment, "inset">,
  ): (outline: IAutoMovieVector3[]) => IAutoMovieVector3[] {
    if (!(scope.inset > 0))
      return (outline: IAutoMovieVector3[]): IAutoMovieVector3[] => outline;
    return AutoMovieEnginePhysicalStanceSupport.prepareShrink(scope.inset);
  }

  /**
   * A swing over distance d lands after the unloading ramp and the quickest
   * minimum-jerk transfer the leg's acceleration bound allows.
   *
   * @param scope The assessment.
   * @returns The reader of a swing's duration from its distance.
   */
  export function prepareSwing(
    scope: AutoMovieEnginePhysicalBalance.IAssessment,
  ): (distance: number) => number {
    const { timing } = scope;
    if (!timing) {
      const declared: number = scope.input.swingDuration ?? 0;
      return (): number => declared;
    }
    const { height, acceleration } = timing;
    return (distance: number): number =>
      AutoMovieEnginePhysicalBalance.duration(distance, height, acceleration);
  }

  /**
   * The capture point diverges through the unloading ramp, the swing and the
   * landed foot's ramp-in, less what a swing under way has spent: the target is
   * where it will be once the new foot bears (Khadiv et al. 2017, Section
   * III-B; Herzog et al. 2016, Section 5.3).
   *
   * @param scope The assessment.
   * @returns The reader of that time from the step's distance.
   */
  export function prepareUntil(
    scope: AutoMovieEnginePhysicalBalance.IAssessment,
  ): (distance: number) => number {
    const ramp: number = scope.timing?.ramp ?? 0;
    const landing: number = scope.timing?.landing ?? 0;
    const { spent } = scope;
    const swing: (distance: number) => number =
      AutoMovieEnginePhysicalBalance.prepareSwing(scope);
    return (distance: number): number =>
      Math.max(0, ramp + swing(distance) + landing - spent);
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
   * ramp before lifting (`AutoMovieEnginePhysicalBalance.prepareAdvance`). A
   * four-support body none of whose capturing steps can be unloaded at once
   * steps the chosen limb with its diagonal, when that pair captures (Chen et
   * al. 2022, Section 2.1, Example 1).
   *
   * @param fixed The body's pattern, limits and gravity's magnitude.
   * @returns The reader of the assessment.
   */
  export function prepareAssess(
    fixed: Pick<
      IAutoMoviePhysicalBalance.IAssessInput,
      | "gravity"
      | "pattern"
      | "maximumStep"
      | "margin"
      | "inset"
      | "swingDuration"
    >,
  ): (
    moment: Omit<
      IAutoMoviePhysicalBalance.IAssessInput,
      | "gravity"
      | "pattern"
      | "maximumStep"
      | "margin"
      | "inset"
      | "swingDuration"
    >,
  ) => IAutoMoviePhysicalBalance.IResult {
    const refused: boolean =
      fixed.gravity <= 0 ||
      fixed.maximumStep <= 0 ||
      fixed.margin < 0 ||
      (fixed.inset !== undefined && fixed.inset < 0);
    // The capture point needs a step once it leaves the outline the stance
    // holds its centre of pressure inside (Koolen et al., Corollary 3).
    const inset: number = fixed.inset ?? 0;
    const held: ReturnType<typeof prepareHeld> = prepareHeld({ inset });
    const hullOf: (points: readonly IAutoMovieVector3[]) => IAutoMovieVector3[] =
      AutoMovieEngineMath.prepareConvexHull2D();
    const limbs: Record<string, IAutoMovieFootfallPattern.ILimb | undefined> =
      Object.create(null);
    if (!refused)
      for (const limb of fixed.pattern.limbs) limbs[limb.bone] ??= limb;
    function limbOf(bone: string): IAutoMovieFootfallPattern.ILimb | undefined {
      return limbs[bone];
    }
    return (
      moment: Omit<
        IAutoMoviePhysicalBalance.IAssessInput,
        | "gravity"
        | "pattern"
        | "maximumStep"
        | "margin"
        | "inset"
        | "swingDuration"
      >,
    ): IAutoMoviePhysicalBalance.IResult => {
      const input: IAutoMoviePhysicalBalance.IAssessInput = {
        ...fixed,
        ...moment,
      };
      const height: number = input.center.y - input.floor;
      if (refused) throw new Error("Invalid physical balance state or limits");
      const omega: number =
      height > 0 ? Math.sqrt(input.gravity / height) : Infinity;
      const capturePoint: IAutoMovieVector3 = {
        x: input.center.x + input.velocity.x / omega + (input.spin?.x ?? 0),
        y: input.floor,
        z: input.center.z + input.velocity.z / omega + (input.spin?.z ?? 0),
      };
      const polygon: IAutoMovieVector3[] = hullOf(
      input.supports.flatMap(
        (support: (typeof input.supports)[number]): IAutoMovieVector3[] =>
          support.points,
      ),
    );
      const outside: number = prepareExcess(polygon)(capturePoint);
      const beyond: number = prepareExcess(held(polygon))(capturePoint);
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
        spent: Math.max(0, timing?.time ?? 0),
      };
      const pair: ReturnType<typeof preparePhysicalBalanceStepPair> =
      preparePhysicalBalanceStepPair(scope);
      const paired: ReturnType<typeof preparePhysicalBalancePairResult> =
      preparePhysicalBalancePairResult(scope);
    // A pair under way is planned again as that pair.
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
          ? paired(lead, partner, pair(lead, partner))
          : result;
      }
      const candidate: ReturnType<
      typeof preparePhysicalBalanceStepCandidate
    > = preparePhysicalBalanceStepCandidate(scope, limbOf);
      const candidates: IPhysicalBalanceStepCandidate[] = input.supports.flatMap(
      (support: (typeof input.supports)[number]): IPhysicalBalanceStepCandidate[] =>
        candidate(support),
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
        const across: ReturnType<typeof prepareAcross> = prepareAcross(
          chosen.support,
          centroid,
        );
        const partner: IAutoMoviePhysicalSupportPatch | undefined = input.supports
        .filter(
          (other: (typeof input.supports)[number]): boolean =>
            other !== chosen.support &&
            !input.unavailable.includes(other.bone) &&
            limbOf(other.bone) !== undefined,
        )
        .sort(
          (
            a: IAutoMoviePhysicalSupportPatch,
            b: IAutoMoviePhysicalSupportPatch,
          ): number => across(a) - across(b),
        )[0];
        const planned: IPhysicalBalanceStepPair | undefined = partner
          ? pair(chosen.support, partner)
          : undefined;
        if (partner && planned?.viable)
        return planned.distance < inset
          ? { ...result, state: "supported" }
          : paired(chosen.support, partner, planned);
      // With no step capturing, the pair is taken when it leaves the capture
      // point less past its new support than the best single step (Khadiv et
      // al. 2017, Section III-B).
        if (
        partner &&
        planned &&
        !chosen.viable &&
        planned.violation < chosen.violation
      )
        return paired(chosen.support, partner, planned);
      }
    // A capturing step shorter than the margin is no step: the margin is the
    // centre-of-pressure law's buffer, so the body holds in double support
    // (Pratt et al., M2V2, Section VII-E1: stop in double support).
      if (timing && chosen.viable && chosen.distance < inset)
      return { ...result, state: "supported" };
      return {
      ...result,
      state: "recovery",
      step: {
        bone: chosen.support.bone,
        target: chosen.target,
        ...(timing
          ? {
              duration: chosen.seconds,
              viable: chosen.viable,
              violation: chosen.violation,
            }
          : {}),
      },
    };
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
   * @returns The reader, from the time ahead times the pendulum frequency,
   *   dimensionless, of the capture point then, world metres, at the capture
   *   point's height.
   */
  export function prepareDiverge(
    capture: IAutoMovieVector3,
    polygon: readonly IAutoMovieVector3[],
  ): (ahead: number) => IAutoMovieVector3 {
    if (polygon.length === 0) return (): IAutoMovieVector3 => ({ ...capture });
    const pressure: IAutoMovieVector3 = prepareNearest(polygon)(capture);
    return (ahead: number): IAutoMovieVector3 => {
      if (ahead <= 0) return { ...capture };
      const growth: number = Math.exp(ahead);
      return {
        x: pressure.x + (capture.x - pressure.x) * growth,
        y: capture.y,
        z: pressure.z + (capture.z - pressure.z) * growth,
      };
    };
  }

  /**
   * The point of a horizontal convex polygon nearest a point: the point itself
   * inside, else its projection on the nearest edge.
   *
   * @param polygon The counter-clockwise hull, world metres.
   * @returns The reader of the polygon point nearest a point, world metres, at
   *   that point's height.
   */
  export function prepareNearest(
    polygon: readonly IAutoMovieVector3[],
  ): (point: IAutoMovieVector3) => IAutoMovieVector3 {
    if (polygon.length === 1) {
      const { x, z } = polygon[0]!;
      return (point: IAutoMovieVector3): IAutoMovieVector3 => ({
        x,
        y: point.y,
        z,
      });
    }
    const edges: IFloorEdge[] = prepareFloorEdges(polygon);
    return (point: IAutoMovieVector3): IAutoMovieVector3 => {
      let inside: boolean = edges.length >= 3;
      let best: IAutoMovieVector3 = { ...point };
      let distance: number = Infinity;
      for (const { a, dx, dz, denominator } of edges) {
        const u: number =
          denominator === 0
            ? 0
            : Math.max(
                0,
                Math.min(
                  1,
                  ((point.x - a.x) * dx + (point.z - a.z) * dz) / denominator,
                ),
              );
        const x: number = a.x + dx * u;
        const z: number = a.z + dz * u;
        const gap: number = Math.hypot(point.x - x, point.z - z);
        if (gap < distance) {
          distance = gap;
          best = { x, y: point.y, z };
        }
        if (dx * (point.z - a.z) - dz * (point.x - a.x) < 0) inside = false;
      }
      return inside ? { ...point } : best;
    };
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
      ? (input.lostSince ?? input.time)
      : undefined;
    return {
      lostSince,
      exhausted:
        input.failedLanding === true ||
        (lostSince !== undefined && input.time - lostSince >= input.duration),
    };
  }

  /**
   * Capture-point feedback toward the actual support hull under an explicit
   * root-target travel bound. This requests a bounded motor target adjustment,
   * never an extra force or a pose write. A failed step alone cannot turn off
   * remaining effort: withdrawal additionally requires the declared measured
   * COM-height recovery limit. The provider owns that limit and its meaning.
   *
   * @param fixed The policy's limits.
   * @returns The reader of one tick's bracing.
   */
  export function prepareBracing(
    fixed: Pick<
      IAutoMoviePhysicalBalanceBracing.IInput,
      "minimumCenterHeight" | "maximumRootShift"
    >,
  ): (
    moment: Omit<
      IAutoMoviePhysicalBalanceBracing.IInput,
      "minimumCenterHeight" | "maximumRootShift"
    >,
  ) => IAutoMoviePhysicalBalanceBracing.IResult {
    /*
     * Capture-point feedback toward the actual support hull under an explicit
     * root-target travel bound. This requests a bounded motor target adjustment,
     * never an extra force or a pose write. A failed step alone cannot turn off
     * remaining effort: withdrawal additionally requires the declared measured
     * COM-height recovery limit. The provider owns that limit and its meaning.
     */
    const { minimumCenterHeight, maximumRootShift } = fixed;
    const refused: boolean = minimumCenterHeight <= 0 || maximumRootShift <= 0;
    return (
      input: Omit<
        IAutoMoviePhysicalBalanceBracing.IInput,
        "minimumCenterHeight" | "maximumRootShift"
      >,
    ): IAutoMoviePhysicalBalanceBracing.IResult => {
      if (refused) throw new Error("Invalid physical bracing policy");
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
          const u: number =
          denominator === 0
            ? 0
            : Math.max(
                0,
                Math.min(
                  1,
                  ((capture.x - a.x) * dx + (capture.z - a.z) * dz) / denominator,
                ),
              );
          const x: number = a.x + dx * u - capture.x;
          const z: number = a.z + dz * u - capture.z;
          const length: number = Math.hypot(x, z);
          if (length >= distance) continue;
          distance = length;
          const scale: number = Math.min(
            1,
            maximumRootShift / Math.max(length, Number.MIN_VALUE),
          );
          shift.x = x * scale;
          shift.z = z * scale;
        }
      }
      return {
      rootStrength:
        input.exhausted && input.center.y - input.floor < minimumCenterHeight
          ? 0
          : 1,
      shift,
    };
    };
  }

  /**
   * The completed fitted balance reference at a replan boundary and the
   * authored placements at that same boundary. A replan in the next interval
   * starts from the previous plan's endpoint; a revision inside the interval
   * starts at the preceding native tick of the previous plan. Without a
   * contiguous previous plan there is no completed reference.
   *
   * @param fixed The body and the cache rate.
   * @returns The reader of the reference at a replan boundary.
   */
  export function prepareReference(
    fixed: Pick<IAutoMoviePhysicalBalanceReference.IInput, "body" | "rate">,
  ): (
    moment: Omit<IAutoMoviePhysicalBalanceReference.IInput, "body" | "rate">,
    samplePrevious?: ReturnType<typeof AutoMovieEnginePhysicalTargetInterval.prepareSample>,
  ) => IAutoMoviePhysicalBalanceReference.IResult {
    /*
     * The completed fitted balance reference at a replan boundary and the authored
     * placements at that same boundary. A replan in the next interval starts from
     * the previous plan's endpoint; a revision inside the interval starts at the
     * preceding native tick of the previous plan. Without a contiguous previous
     * plan there is no completed reference.
     */
    const { rate } = fixed;
    const { targets } = fixed.body;
    const bones: string[] = fixed.body.profile.segments.map(
      (segment: IAutoMoviePhysicalSegment): string => segment.bone,
    );
    return (
      input: Omit<IAutoMoviePhysicalBalanceReference.IInput, "body" | "rate">,
      samplePrevious?: ReturnType<typeof AutoMovieEnginePhysicalTargetInterval.prepareSample>,
    ): IAutoMoviePhysicalBalanceReference.IResult => {
      const previous: IAutoMoviePhysicalTargetInterval.IPlan | undefined =
      input.previous;
      if (previous?.step === input.step - 1)
      return {
        completed: previous.targets,
        before: targets[input.step - 1]!.segments,
      };
      if (previous?.step !== input.step) return undefined;
      const ratio: number = Math.max(
        0,
        Math.min(1, input.start * rate - (input.step - 1)),
      );
      return {
      completed: Object.fromEntries(
        Object.entries(
          (samplePrevious ?? AutoMovieEnginePhysicalTargetInterval.prepareSample(previous, rate))(input.start),
        ).map(
          ([bone, goal]: [string, IAutoMovieSamplePhysicalTarget.IResult]): [
            string,
            IAutoMovieRigidTransform,
          ] => [bone, goal.pose],
        ),
      ),
      before: Object.fromEntries(
        bones.map((bone: string): [string, IAutoMovieRigidTransform] => [
          bone,
          preparePhysicalTargetSampler(
            targets[input.step - 1]!.segments[bone]!,
            input.target.segments[bone]!,
            rate,
          )(ratio).pose,
        ]),
      ),
    };
    };
  }

  /**
   * Fit world support intent in the measured floating-base frame. Reach-derived
   * lowering remains a separate root motor request; no lowered virtual root is
   * passed off as the actual stance frame.
   *
   * @param fixed The profile, pattern, root's bone, floor and budgets.
   * @returns The reader of the fitted targets from the root's actual pose, the
   *   targets and goals and the planted endpoints.
   */
  export function preparePlanTargets(
    fixed: IPlanTargetsFixed,
  ): (moment: IPlanTargetsMoment) => IAutoMoviePlanPhysicalSupportTargets.IResult {
    /*
     * Fit world support intent in the measured floating-base frame. Reach-derived
     * lowering remains a separate root motor request; no lowered virtual root is
     * passed off as the actual stance frame.
     */
    const { profile, pattern, root, maximumRootDrop } = fixed;
    const rebase: ReturnType<
      typeof AutoMovieEnginePhysics.prepareRebasePhysicalTargets
    > = AutoMovieEnginePhysics.prepareRebasePhysicalTargets(root);
    const limbs: IPlanTargetsLimb[] = pattern.limbs.map(
      (limb: IAutoMovieFootfallPattern["limbs"][number]): IPlanTargetsLimb => ({
        bone: limb.bone,
        endpoint: AutoMovieEnginePhysics.preparePhysicalSupportPoint(
          limb.localPoint,
        ),
      }),
    );
    const drop: ReturnType<
      typeof AutoMovieEnginePhysics.preparePhysicalSupportRootDrop
    > = AutoMovieEnginePhysics.preparePhysicalSupportRootDrop({
      profile,
      pattern,
    });
    const fit: ReturnType<
      typeof AutoMovieEnginePhysics.preparePlanPhysicalFloorSupportTargets
    > = AutoMovieEnginePhysics.preparePlanPhysicalFloorSupportTargets({
      profile,
      pattern,
      floor: fixed.floor,
      maximumRootDrop: 0,
      passes: 1,
      iterations: fixed.iterations,
      tolerance: fixed.tolerance,
    });
    return (
      input: IPlanTargetsMoment,
    ): IAutoMoviePlanPhysicalSupportTargets.IResult => {
      const original: IAutoMovieRigidTransform = input.targets[root]!;
      const targets: Record<string, IAutoMovieRigidTransform> = rebase(
        input.seed ?? input.targets,
        input.pose,
      );
      const goals: Record<string, IAutoMovieVector3> = Object.fromEntries(
        limbs.map(({ bone, endpoint }): [string, IAutoMovieVector3] => [
          bone,
          input.goals[bone] ?? endpoint(input.targets[bone]!),
        ]),
      );
      const rootDrop: number = drop({
        maximumRootDrop,
        targets: rebase(input.targets, input.intent ?? original),
        goals,
      });
      const fitted: IAutoMoviePlanPhysicalFloorSupportTargets.IResult = fit({
        planted: input.planted,
        targets,
        goals,
        endpointHeights: Object.fromEntries(
          input.planted.map((bone: string): [string, number] => [
            bone,
            goals[bone]!.y,
          ]),
        ),
      });
      return { targets: fitted.targets, residuals: fitted.residuals, rootDrop };
    };
  }

  /** What every fit of a body's balance targets shares. */
  export interface IPlanTargetsFixed
    extends Pick<
      IAutoMoviePlanPhysicalBalanceTargets.IInput,
      | "profile"
      | "pattern"
      | "floor"
      | "maximumRootDrop"
      | "iterations"
      | "tolerance"
    > {
    /** The root's bone. */
    root: string;
  }

  /** One fit's targets, goals and planted endpoints. */
  export interface IPlanTargetsMoment
    extends Pick<
      IAutoMoviePlanPhysicalBalanceTargets.IInput,
      "targets" | "seed" | "goals" | "intent" | "planted"
    > {
    /** The root's actual pose, world. */
    pose: IAutoMovieRigidTransform;
  }

  /**
   * What the balance controller reads of one body this substep, shared by its
   * phases (`AutoMovieEnginePhysicalBalance.prepareAdvance`): the segments' actual
   * state, the supports' measured loads, the authored placements and the
   * policy's limbs. Every reading is a function of the input alone; nothing
   * here writes a body or the recovery's state, and a reading that depends on
   * the state takes the part of it that it reads as an argument.
   *
   * @param fixed The body's profile, segments and policy, the substep, gravity's
   *   magnitude and the floor's height.
   * @returns The limbs, their masses and the reader of the readings from the
   *   authored placements and endpoint velocities, the endpoints authored
   *   motion owns, the present time and the supports: the mass centre's
   *   position and velocity found now, the rest computed when asked for.
   */
  export function prepareSense(
    fixed: Pick<
      AutoMovieEnginePhysicalBalanceTypes.ISenseInput,
      "profile" | "segments" | "policy" | "dt" | "gravity" | "floor"
    >,
  ): IPreparedSense {
    /*
     * What the balance controller reads of one body this substep, shared by its
     * phases (`advancePhysicalBalance`): the segments' actual state, the supports'
     * measured loads, the authored placements and the policy's limbs. Every reading
     * is a function of the input alone; nothing here writes a body or the
     * recovery's state, and a reading that depends on the state takes the part of
     * it that it reads as an argument.
     * Parameter fixed: The body's profile, segments and policy, the substep,
     * gravity's magnitude and the floor's height.
     * Returns: The limbs, their masses and the reader of the readings: the mass
     * centre's position and velocity found now, the rest computed when asked for.
     */
    const { profile, segments, dt, floor } = fixed;
    const limbs: readonly AutoMovieEnginePhysicalBalanceTypes.ILimb[] =
      fixed.policy.pattern.limbs;
    const shares: number[] = profile.segments.map(
      (segment: IAutoMoviePhysicalSegment): number =>
        segment.mass / profile.mass,
    );
    const weight: number = profile.mass * fixed.gravity;
    const native: AutoMovieEnginePhysicalBalanceTypes.PoseLookup =
      readNativePhysicalSupportPose(profile, segments);
    const carried: ISenseLimb[] = limbs.map(
      (limb: AutoMovieEnginePhysicalBalanceTypes.ILimb): ISenseLimb => {
        const { bone } = limb;
        const index: number = physicalSegmentIndex(profile, bone);
        const segment: IAutoMoviePhysicalSegment | undefined =
          profile.segments[index];
        const carriers: readonly string[] = limb.contacts ?? [bone];
        return {
          bone,
          carriers,
          rigid: segments[index],
          endpoint: AutoMovieEnginePhysics.preparePhysicalSupportPoint(
            limb.localPoint,
          ),
          footprint: preparePhysicalSupportFootprint(profile, limb, floor),
          grounded: preparePhysicalSupportGrounded(
            profile,
            limb,
            floor,
          ),
          vertices: (segment
            ? collectPhysicalSupportColliders(segment)
            : []
          )
            .flatMap(
              (shape: IAutoMoviePhysicalShape): readonly IAutoMovieVector3[] =>
                readPhysicalColliderCorners(shape) ?? [],
            )
            .map((vertex: IAutoMovieVector3) =>
              AutoMovieEnginePhysics.preparePhysicalSupportPoint(vertex),
            ),
          hang: AutoMovieEnginePhysicalSwingReference.prepareHang({
            profile,
            carriers,
          }),
          mass: [...limb.chain, ...(limb.contacts ?? [])]
            .filter((bone, index, list) => list.indexOf(bone) === index)
            .reduce(
              (sum: number, bone: string): number =>
                sum +
                (profile.segments.find(
                  (candidate: IAutoMoviePhysicalSegment): boolean =>
                    candidate.bone === bone,
                )?.mass ?? 0),
              0,
            ),
        };
      },
    );

    // The root segment: the one no joint has as its child.
    const rootAt: number = profile.segments.findIndex(
      (segment: IAutoMoviePhysicalSegment): boolean =>
        !profile.joints.some((joint) => joint.child === segment.bone),
    );
    const root: AutoMovieEnginePhysicalBalanceTypes.ISenseRoot = {
      segment: profile.segments[rootAt]!,
      body: segments[rootAt]!,
    };
    function actual(limb: number): IAutoMovieVector3 {
      const { rigid, endpoint } = carried[limb]!;
      return endpoint({
        position: rigid!.translation(),
        rotation: rigid!.rotation(),
      });
    }
    function legMass(limb: number): number {
      return carried[limb]!.mass;
    }
    function latch(
      limb: number,
    ): NonNullable<AutoMovieEnginePhysicalStanceSeat.ISeat["anchor"]> {
      return {
        point: actual(limb),
        rotation: { ...carried[limb]!.rigid!.rotation() },
      };
    }
    function grounded(limb: number): boolean {
      return carried[limb]!.grounded(native);
    }
    function read(
      input: ISenseMoment,
    ): AutoMovieEnginePhysicalBalanceTypes.ISense {
      const { targets } = input;
      let center: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
      let velocity: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
      for (const [index, segment] of profile.segments.entries()) {
        const rigid: AutoMovieEngineXpbdBody = segments[index]!;
        const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          rigid.translation(),
          AutoMovieEngineQuaternion.rotateVector(
            rigid.rotation(),
            segment.centerOfMass,
          ),
        );
        const share: number = shares[index]!;
        center = AutoMovieEngineVector3.add(
        center,
        AutoMovieEngineVector3.scale(point, share),
      );
        velocity = AutoMovieEngineVector3.add(
        velocity,
        AutoMovieEngineVector3.scale(
          rigid.velocityAtPoint(point),
          share,
        ),
      );
      }

    // Each limb's support this substep, if it has one.
      const supports: (IAutoMovieCollectPhysicalSupports.ISupport | undefined)[] =
      carried.map(({ bone }: ISenseLimb) =>
        input.supports.find(
          (support: IAutoMovieCollectPhysicalSupports.ISupport): boolean =>
            support.bone === bone,
        ),
      );
      function authored(limb: number): IAutoMovieVector3 {
        const { bone, endpoint } = carried[limb]!;
        return endpoint(targets[bone]!);
      }
      function footprint(
      limb: number,
      state: Readonly<
        Pick<IAutoMoviePhysicalRecoveryState, "seating" | "offsets">
      >,
      at?: IAutoMovieVector3,
    ): IAutoMoviePhysicalSupportPatch {
      // A seated foot bears with its outline where it is planted: its authored
      // pose moved by its landed offset. An unseated one bears on its face at
      // its present pose, the edge it rolled onto (`AutoMovieEnginePhysicalStanceBalance
    // .support`).
        const { bone, footprint: outline } = carried[limb]!;
        const seat =
        state.seating !== undefined && Object.hasOwn(state.seating, bone)
          ? state.seating[bone]
          : undefined;
        const offset: IAutoMovieVector3 =
        at !== undefined
          ? AutoMovieEngineVector3.subtract(at, authored(limb))
          : (state.offsets[bone] ?? { x: 0, y: 0, z: 0 });
        const points: IAutoMovieVector3[] = outline(
        at !== undefined || (seat && (seat.flat ?? 1) > 0)
          ? (carrier: string): IAutoMovieRigidTransform | undefined => {
              const pose: IAutoMovieRigidTransform | undefined =
                targets[carrier];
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
          : native,
      );
        if (points.length === 0) {
          const standing: IAutoMovieVector3 = actual(limb);
          points.push({ x: standing.x, y: floor, z: standing.z });
        }
        return {
        bone,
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
      ...fixed,
      ...input,
      limbs,
      center,
      velocity,
      weight,
      root,
      load: (limb: number): number => (supports[limb]?.impulse ?? 0) / dt,
      touching: (limb: number): boolean =>
        (supports[limb]?.samples.length ?? 0) > 0,
      grounded,
      spread: (limb: number): number => {
        const { bone, rigid, vertices } = carried[limb]!;
        const goal: IAutoMovieRigidTransform | undefined = targets[bone];
        if (!goal || !rigid) return 0;
        if (vertices.length === 0) return 0;
        const planted: number[] = vertices.map(
          (vertex): number => vertex(goal).y,
        );
        const lowest: number = Math.min(...planted);
        const pose: IAutoMovieRigidTransform = {
          position: rigid.translation(),
          rotation: rigid.rotation(),
        };
        const heights: number[] = vertices
          .filter(
            (_, index: number): boolean =>
              planted[index]! <=
              lowest + AutoMovieEnginePhysicalStanceBalance.LIFT,
          )
          .map((vertex): number => vertex(pose).y);
        return Math.max(...heights) - Math.min(...heights);
      },
      authored,
      actual,
      latch,
      legMass,
      hang: (limb: number): number => {
        const { carriers, hang } = carried[limb]!;
        const at: IAutoMovieVector3 = actual(limb);
        const rest: IAutoMovieVector3 = authored(limb);
        const shift: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
          at,
          rest,
        );
        return hang({
          planned: (place: number): IAutoMovieRigidTransform | undefined => {
            const goal: IAutoMovieRigidTransform | undefined =
              targets[carriers[place]!];
            return goal
              ? {
                  position: AutoMovieEngineVector3.add(goal.position, shift),
                  rotation: goal.rotation,
                }
              : undefined;
          },
          endpoint: at,
          planted: (place: number): IAutoMovieRigidTransform | undefined =>
            targets[carriers[place]!],
          rest,
        });
      },
      footprint,
      inset: (
        limb: number,
        offsets: IAutoMoviePhysicalRecoveryState["offsets"],
      ): IAutoMovieVector3 => {
        const endpoint: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          authored(limb),
          offsets[carried[limb]!.bone] ?? { x: 0, y: 0, z: 0 },
        );
        const patch: IAutoMoviePhysicalSupportPatch = footprint(
          limb,
          { offsets },
          endpoint,
        );
        return {
          x: patch.position.x - endpoint.x,
          y: 0,
          z: patch.position.z - endpoint.z,
        };
      },
    };
    }
    return { limbs, legMass, read };
  }

  /** A body's prepared readings. */
  export interface IPreparedSense {
    /** The policy's supporting limbs, in pattern order. */
    limbs: readonly AutoMovieEnginePhysicalBalanceTypes.ILimb[];

    /** A limb's swinging mass, kilograms. */
    legMass(limb: number): number;

    /** The readings of one substep. */
    read(moment: ISenseMoment): AutoMovieEnginePhysicalBalanceTypes.ISense;
  }

  /** What the readings are taken from at one substep. */
  export type ISenseMoment = Omit<
    AutoMovieEnginePhysicalBalanceTypes.ISenseInput,
    "profile" | "segments" | "policy" | "dt" | "gravity" | "floor"
  >;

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
   * @param fixed The body's profile and segments, its root and the native step.
   * @returns The reader, from the goals, gains and demands, of the task: the
   *   mass center, the force and the moment.
   */
  export function prepareCentroidalTask(
    fixed: Pick<
      AutoMovieEnginePhysicalBalanceTypes.ICentroidalTaskInput,
      "profile" | "segments" | "root" | "dt"
    >,
  ): (
    moment: Omit<
      AutoMovieEnginePhysicalBalanceTypes.ICentroidalTaskInput,
      "profile" | "segments" | "root" | "dt"
    >,
  ) => AutoMovieEngineXpbdWorld.IRootTask {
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
     * Parameter fixed: The body's profile and segments, its root and the native
     * step.
     * Returns: The reader of the task: the mass center, the force and the moment.
     */
    const parts: ICentroidalPart[] = fixed.profile.segments.map(
      (segment: IAutoMoviePhysicalSegment, index: number): ICentroidalPart => ({
        segment,
        rigid: fixed.segments[index]!,
        aim: AutoMovieEnginePhysics.preparePhysicalSupportPoint(
          segment.centerOfMass,
        ),
      }),
    );
    const mass: number = fixed.profile.segments.reduce(
      (sum: number, segment: IAutoMoviePhysicalSegment): number =>
        sum + segment.mass,
      0,
    );
    const forceOf: ReturnType<
      typeof AutoMovieEnginePhysicalTracking.prepareForce
    > = AutoMovieEnginePhysicalTracking.prepareForce(fixed.dt);
    return (
      input: Omit<
        AutoMovieEnginePhysicalBalanceTypes.ICentroidalTaskInput,
        "profile" | "segments" | "root" | "dt"
      >,
    ): AutoMovieEngineXpbdWorld.IRootTask => {
      let center: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
      let velocity: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
      let planned: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
      let plannedVelocity: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
      for (const { segment, rigid, aim: aimOf } of parts) {
        const goal: IAutoMovieSamplePhysicalTarget.IResult =
        input.goals[segment.bone]!;
        const at: IAutoMovieVector3 = rigid.worldCom();
        const aim: IAutoMovieVector3 = aimOf(goal.pose);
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
      const root: IAutoMovieSamplePhysicalTarget.IResult = input.goals[fixed.root]!;
      const reference: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(planned, 1 / mass),
        AutoMovieEngineVector3.subtract(input.rootGoal, root.pose.position),
      );
      const referenceVelocity: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(plannedVelocity, 1 / mass),
        AutoMovieEngineVector3.subtract(input.rootVelocity, root.velocity),
      );
      const origin: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
        center,
        1 / mass,
      );
      let force: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        forceOf(
          AutoMovieEngineVector3.subtract(reference, origin),
          AutoMovieEngineVector3.subtract(
            AutoMovieEngineVector3.scale(velocity, 1 / mass),
            referenceVelocity,
          ),
          mass,
          input.stiffness,
          input.damping,
          input.maximumForce,
        ),
        input.weight,
      );
      const magnitude: number = AutoMovieEngineVector3.length(force);
      if (magnitude > input.maximumForce)
      force = AutoMovieEngineVector3.scale(force, input.maximumForce / magnitude);
      return { origin, force, torque: input.torque };
    };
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
   * @param fixed The program's weights, margin and control period; weights are
   *   the reference's, the rate weights already divided by the control period
   *   squared.
   * @returns The solve of the program's terms, points and matrices in the
   *   caller's horizontal frame, metres: the feedback pair, or null.
   */
  export function prepareIcpControllerQp(
    fixed: AutoMovieEnginePhysicalBalanceTypes.IIcpControllerQpFixed,
  ): (
    input: AutoMovieEnginePhysicalBalanceTypes.IIcpControllerQpInput,
  ) => AutoMovieEnginePhysicalBalanceTypes.IIcpControllerQpSolution | null {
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
     * Parameter fixed: The program's weights, margin and control period; weights are
     * the reference's, the rate weights already divided by the control period
     * squared.
     * Returns: The solve of the program's terms, points and matrices in the caller's
     * horizontal frame, metres: the feedback pair, or null.
     * ://github.com/ihmcrobotics/ihmc-open-robotics-software/blob/4d2cfccb1e2307d7c98455d4bb942ca8742839c2/ihmc-common-walking-control-modules/src/main/java/us/ihmc/commonWalkingControlModules/capturePoint/controller/ICPControllerQPSolver.java
     * ://github.com/ihmcrobotics/ihmc-open-robotics-software/blob/4d2cfccb1e2307d7c98455d4bb942ca8742839c2/ihmc-common-walking-control-modules/src/main/java/us/ihmc/commonWalkingControlModules/capturePoint/controller/ICPControllerQPInputCalculator.java
     * ://github.com/ihmcrobotics/ihmc-open-robotics-software/blob/4d2cfccb1e2307d7c98455d4bb942ca8742839c2/ihmc-common-walking-control-modules/src/main/java/us/ihmc/commonWalkingControlModules/capturePoint/controller/ICPControllerQPConstraintCalculator.java
     * @see https://github.com/ihmcrobotics/ihmc-open-robotics-software/blob/4d2cfccb1e2307d7c98455d4bb942ca8742839c2/ihmc-common-walking-control-modules/src/main/java/us/ihmc/commonWalkingControlModules/capturePoint/controller/ICPControllerQPSolver.java
     * @see https://github.com/ihmcrobotics/ihmc-open-robotics-software/blob/4d2cfccb1e2307d7c98455d4bb942ca8742839c2/ihmc-common-walking-control-modules/src/main/java/us/ihmc/commonWalkingControlModules/capturePoint/controller/ICPControllerQPInputCalculator.java
     * @see https://github.com/ihmcrobotics/ihmc-open-robotics-software/blob/4d2cfccb1e2307d7c98455d4bb942ca8742839c2/ihmc-common-walking-control-modules/src/main/java/us/ihmc/commonWalkingControlModules/capturePoint/controller/ICPControllerQPConstraintCalculator.java
     */
    const { dynamicsWeight, directionWeight } = fixed;
    const empty: IProgramTerms = {
      quadratic: Array.from({ length: 4 }, (): number[] =>
        new Array<number>(4).fill(0),
      ),
      linear: new Array<number>(4).fill(0),
    };
    const cmpBlock: AutoMovieEnginePhysicalBalanceTypes.IIcpControllerQpMatrix =
      diagonal(fixed.cmpWeight);
    const rateBlock: AutoMovieEnginePhysicalBalanceTypes.IIcpControllerQpMatrix =
      diagonal(fixed.rateWeight);
    const copRate0: ReturnType<typeof prepareQuadraticTask> =
      prepareQuadraticTask(0, fixed.copCmpRateWeight);
    const copRate2: ReturnType<typeof prepareQuadraticTask> =
      prepareQuadraticTask(2, fixed.copCmpRateWeight);
    const rate0: ReturnType<typeof prepareQuadraticTask> =
      prepareQuadraticTask(0, fixed.rateWeight);
    const rate2: ReturnType<typeof prepareQuadraticTask> =
      prepareQuadraticTask(2, fixed.rateWeight);
    const copRows: ReturnType<typeof prepareCopRows> = prepareCopRows(
      fixed.safeDistance,
    );
    const rateRows: ReturnType<typeof prepareRateRows> = prepareRateRows(
      fixed.dt,
    );
    return (
      input: AutoMovieEnginePhysicalBalanceTypes.IIcpControllerQpInput,
    ): AutoMovieEnginePhysicalBalanceTypes.IIcpControllerQpSolution | null => {
    // CoP feedback minimization dCoP^T Q dCoP (l.605-609; InputCalculator
    // l.35-38, l.216-224) and CMP feedback minimization dCMP^T Q dCMP
    // (l.614-618; l.50-53, l.234-242).
      const weighted: IProgramTerms = withBlock(
        withBlock(empty, 0, 0, input.copWeight),
        2,
        2,
        cmpBlock,
      );

    // Feedback rate (l.623-633; InputCalculator l.65-102, l.177-192,
    // l.252-261): each feedback toward its previous solution at the CoP-CMP
    // rate weight, and the total feedback dCoP + dCMP toward the previous
    // total at the feedback rate weight, whose cross blocks couple the two.
    // The previous total is their sum (l.913-918).
      const total: AutoMovieEnginePhysicalPlanarPolygon.IPoint = {
        x: input.previous.cop.x + input.previous.cmp.x,
        y: input.previous.cop.y + input.previous.cmp.y,
      };
      const separate: IProgramTerms = copRate2(
        copRate0(weighted, input.previous.cop),
        input.previous.cmp,
      );
      const together: IProgramTerms = rate2(rate0(separate, total), total);
      const rated: IProgramTerms = withBlock(
        withBlock(together, 0, 2, rateBlock),
        2,
        0,
        rateBlock,
      );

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
      const dynamics: IProgramTerms = {
      quadratic: Array.from(
        { length: 4 },
        (_: unknown, i: number): number[] =>
          Array.from(
            { length: 4 },
            (__: unknown, j: number): number =>
              dynamicsWeight *
              (jacobian[0]![i]! * jacobian[0]![j]! +
                jacobian[1]![i]! * jacobian[1]![j]!),
          ),
      ),
      linear: Array.from(
        { length: 4 },
        (_: unknown, i: number): number =>
          dynamicsWeight *
          (jacobian[0]![i]! * input.error.x + jacobian[1]![i]! * input.error.y),
      ),
    };
      let program: IProgramTerms = submitted(rated, dynamics);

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
      if (directionWeight !== 0) {
        const norm: number = Math.hypot(input.direction.x, input.direction.y);
        if (norm === 0) return null;
        const d: AutoMovieEnginePhysicalPlanarPolygon.IPoint = {
          x: input.direction.x * (1 / norm),
          y: input.direction.y * (1 / norm),
        };
        const row: number[] = [d.y, -d.x, d.y, -d.x];
        program = submitted(program, {
        quadratic: dynamics.quadratic.map((line, i: number): number[] =>
          line.map(
            (value: number, j: number): number =>
              value + directionWeight * row[i]! * row[j]!,
          ),
        ),
        linear: dynamics.linear,
      });
      }

      const rows: AutoMovieEnginePhysics.ISolveDenseActiveSetRow[] = [
        ...copRows(input.support, input.feedForwardCop),
        ...magnitudeRows(input.maximum),
        ...rateRows(input.rateLimit, total),
      ];
      const solution: number[] | null = AutoMovieEnginePhysics.solveDenseActiveSet(
        {
          quadratic: program.quadratic,
          linear: program.linear,
          rows,
        },
      );
      return solution
        ? {
            cop: { x: solution[0]!, y: solution[1]! },
            cmp: { x: solution[2]!, y: solution[3]! },
          }
        : null;
    };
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
    let scope: AutoMovieEnginePhysicalDisturbanceResponse.IResponse =
      AutoMovieEnginePhysicalDisturbanceResponse.test(
        AutoMovieEnginePhysicalDisturbanceResponse.create(input),
      );
    const { omega, t0, tolerance, across } = scope;
    for (let guard: number = 0; guard < 256; ++guard) {
      const push: number = scope.pushes[0]?.seconds ?? Number.POSITIVE_INFINITY;
      const event: number =
        scope.mode === "single"
          ? scope.step!.touchdown
          : scope.trigger !== undefined
            ? scope.trigger.time
            : scope.hold !== undefined
              ? scope.hold.done
              : (scope.standingEnd ?? Number.POSITIVE_INFINITY);
      const next: number = Math.min(push, event);
      const followed: AutoMovieEnginePhysicalDisturbanceFollow.IFollowResult =
        scope.motion.follow({
          phase: scope.mode,
          start: scope.t,
          end: next,
          xi: scope.state.xi,
          c: scope.state.c,
        });
      scope = {
        ...scope,
        pieces: [...scope.pieces, ...followed.pieces],
        state: followed.state,
      };
      if (next === Infinity) break;
      scope = { ...scope, t: next };

      // A push, the trigger, the touchdown, the transfer to standing's exit
      // and the standing cubic's end, in that order at one instant.
      if (push <= event)
        scope = AutoMovieEnginePhysicalDisturbanceBranches.push(scope);
      else if (
        scope.mode !== "single" &&
        scope.trigger !== undefined &&
        scope.t >= scope.trigger.time
      )
        scope = AutoMovieEnginePhysicalDisturbanceBranches.trigger(scope);
      else if (scope.mode === "single")
        scope = AutoMovieEnginePhysicalDisturbanceBranches.touchdown(scope);
      else if (scope.hold !== undefined)
        scope = AutoMovieEnginePhysicalDisturbanceBranches.exit(scope);
      else scope = AutoMovieEnginePhysicalDisturbanceBranches.end(scope);
      if (scope.fallen !== undefined) break;
    }
    const { t, mode, state, footstep, fallen, swings, contacts } = scope;

    // The response's settling: the last piece's error within the tolerance of
    // its plan, from its decay.
    // A response that falls at its first push has no moving span: it holds
    // the state just after the push.
    const pieces: IPiece[] =
      scope.pieces.length > 0
        ? scope.pieces
        : [
            AutoMovieEnginePhysicalDisturbanceFollow.preparePiece(
              {
                start: t0,
                end: Number.POSITIVE_INFINITY,
                phase: mode,
                saturated: false,
                form: { kind: "exp", start: t0, q: state.xi, r: { x: 0, z: 0 } },
                errors: [],
                c0: state.c,
              },
              omega,
            ),
          ];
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
    const branches: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanBranch[] =
      fallen === undefined &&
      !scope.branches.some((branch): boolean => branch.kind === "end")
        ? [...scope.branches, { kind: "end", time: settled }]
        : scope.branches;
    return AutoMovieEnginePhysicalDisturbanceFollow.prepareSpan({
      pieces,
      branches,
      footstep,
      input,
      end: settled,
      feet: input.feet.map(
        (
          foot: Foot,
          place: number,
        ): ((t: number) => AutoMovieEnginePhysicalIcpPlannerTools.IFloor) => {
          const { origin } = foot.frame;
          // The foot leaves its stand after its first swing starts.
          const leaving: number =
            swings.find((swing: ISwing): boolean => swing.limb === place)
              ?.start ?? Number.POSITIVE_INFINITY;
          const swingAt: ReturnType<
            typeof AutoMovieEnginePhysicalDisturbanceFollow.prepareSwingAt
          > = AutoMovieEnginePhysicalDisturbanceFollow.prepareSwingAt(
            swings,
            place,
            foot.bone,
          );
          return (t: number): AutoMovieEnginePhysicalIcpPlannerTools.IFloor =>
            leaving < t ? swingAt(t).position : origin;
        },
      ),
      contacts,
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

  /** One controller substep's result, {@link prepareAdvance}. */
  export interface IAdvanceResult
    extends IAutoMovieAdvancePhysicalBalance.IResult {
    /**
     * The bounded joint motor demands with the recovery's accumulated, in the
     * profile's joint order; absent when none are kept.
     */
    actuation?: (IAutoMovieVector3 | undefined)[];
  }

  /** The inputs of one controller substep, {@link prepareAdvance}. */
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
    state: Readonly<IAutoMoviePhysicalRecoveryState>;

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

    /** The current film time, seconds. */
    time: number;

    /** The fixed step, seconds. */
    dt: number;

    /** The downward gravity's magnitude, metres per second squared. */
    gravity: number;

    /** The floor's height, metres. */
    floor: number;

    /**
     * Bounded joint motor demands by joint, which the Cartesian endpoint
     * demands accumulate onto; absent, none are kept.
     */
    actuation?: (IAutoMovieVector3 | undefined)[] | undefined;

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

  /** The inputs of the authored handoff phase, {@link prepareHandoff}. */
  export interface IHandoffInput {
    /** The recovery's state. */
    state: Readonly<IAutoMoviePhysicalRecoveryState>;

    /** The endpoints authored motion owns this substep; absent, none. */
    unavailable?: readonly string[];

    /** The present local time, seconds. */
    time: number;

    /** Where the handoff is recorded; absent, nowhere. */
    trace?: IAutoMovieEnginePhysicalBalanceTrace[];
  }

  /** The inputs of the landing-ramp phase, {@link prepareRamp}. */
  export interface IRampInput {
    /** The recovery's state. */
    state: Readonly<IAutoMoviePhysicalRecoveryState>;

    /** The body's readings. */
    sense: AutoMovieEnginePhysicalBalanceTypes.ISense;

    /** The state's steps under way. */
    steps: readonly ILimbStep[];
  }

  /** The inputs of the stance phase, {@link prepareStance}. */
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
    | "time"
  > {
    /** The profile's segments and mass. */
    profile: Pick<
      AutoMovieEnginePhysicalBalanceTypes.ISense["profile"],
      "segments" | "mass"
    >;
  }

  /** The inputs of the plan phase, {@link preparePlan}. */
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

  /** The inputs of the swing phase, {@link prepareSwingPhase}. */
  export interface ISwingInput {
    /** The recovery's state after the plan phase. */
    state: Readonly<IAutoMoviePhysicalRecoveryState>;

    /** The body's readings. */
    sense: AutoMovieEnginePhysicalBalanceTypes.ISense;

    /** The state's steps under way, the swing's first. */
    steps: readonly ILimbStep[];

    /** Where the swing is recorded; absent, nowhere. */
    trace?: IAutoMovieEnginePhysicalBalanceTrace[];
  }

  /** A drive's feed-forward: a force at a lifted limb's endpoint. */
  export interface IDrive {
    /** The limb's place in the readings' limbs. */
    limb: number;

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

  /** The inputs of the settle phase, {@link prepareSettle}. */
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

  /*
   * A limb of the pattern and its endpoint's reader.
   */
  interface IPlanTargetsLimb {
    bone: string;
    endpoint: (pose: IAutoMovieRigidTransform) => IAutoMovieVector3;
  }

  /*
   * A supporting limb as the readings read it: its carriers, its endpoint's body
   * and the readers of its shapes.
   */
  interface ISenseLimb {
    bone: string;
    carriers: readonly string[];
    rigid: AutoMovieEngineXpbdBody | undefined;
    endpoint: (pose: IAutoMovieRigidTransform) => IAutoMovieVector3;
    footprint: ReturnType<typeof preparePhysicalSupportFootprint>;
    grounded: ReturnType<typeof preparePhysicalSupportGrounded>;
    vertices: ((pose: IAutoMovieRigidTransform) => IAutoMovieVector3)[];
    hang: ReturnType<
      typeof AutoMovieEnginePhysicalSwingReference.prepareHang
    >;
    mass: number;
  }

  /*
   * A segment of the momentum task: its body and its mass center's reader.
   */
  interface ICentroidalPart {
    segment: IAutoMoviePhysicalSegment;
    rigid: AutoMovieEngineXpbdBody;
    aim: (pose: IAutoMovieRigidTransform) => IAutoMovieVector3;
  }
}

/*
 * A body's disturbance response's inputs from the state just after its first
 * push: the centre of mass and its velocity, the pendulum's rate the plan holds
 * (`physicalBalancePlan.omega`), the planted limbs as the planner reads them
 * (`AutoMovieEnginePhysicalSupportSole.prepareFoot`, each on its side), the authored
 * capture point and rate (`preparePhysicalAuthoredCapture`), the later pushes and
 * the policy's step range and reaction time.
 */
function prepareDisturbance(
  profile: IAutoMoviePhysicalProfile,
  limbs: readonly AutoMovieEnginePhysicalBalanceTypes.ILimb[],
): (
  state: IAutoMoviePhysicalRecoveryState,
  sense: AutoMovieEnginePhysicalBalanceTypes.ISense,
  stated: AutoMovieEnginePhysicalBalance.IDisturbance,
) => NonNullable<IAutoMoviePhysicalRecoveryState["span"]> {
  const planOmega: ReturnType<
    typeof AutoMovieEnginePhysicalBalance.preparePlanOmega
  > = AutoMovieEnginePhysicalBalance.preparePlanOmega(profile);
  const capture: ReturnType<typeof preparePhysicalAuthoredCapture> =
    preparePhysicalAuthoredCapture(profile);
  const feet: IDisturbanceFoot[] = limbs.map(
    (limb, index): IDisturbanceFoot => ({
      foot: AutoMovieEnginePhysicalSupportSole.prepareFoot(
        profile,
        limb.bone,
        index,
      ),
      side: AutoMovieEnginePhysicalSupportSole.prepareSide(limbs, index),
    }),
  );
  return (
    state: IAutoMoviePhysicalRecoveryState,
    sense: AutoMovieEnginePhysicalBalanceTypes.ISense,
    stated: AutoMovieEnginePhysicalBalance.IDisturbance,
  ): NonNullable<IAutoMoviePhysicalRecoveryState["span"]> => {
    const omega: number = state.omega ?? planOmega(sense, state);
    const authored: IAuthoredCaptureDesired = capture(
      sense,
      state,
      omega,
    );
    return {
    time: sense.time,
    center: { ...sense.center },
    velocity: { ...sense.velocity },
    omega,
    mass: sense.profile.mass,
    gravity: sense.gravity,
    feet: feet.map(
      ({ foot, side }): AutoMovieEnginePhysicalSupportSole.IFoot =>
        foot(sense, state, side(sense)),
    ),
    authored: {
      position: { ...authored.position },
      velocity: { ...authored.velocity },
    },
    pushes: stated.pushes.map(
      (
        push: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanPush,
      ) => ({
        time: push.seconds,
        velocity: { ...push.velocity },
      }),
    ),
    maximumStep: sense.policy.maximumStep,
    ...(sense.policy.reactionDelay !== undefined
      ? { reactionDelay: sense.policy.reactionDelay }
      : {}),
    floor: sense.floor,
  };
  };
}

/*
 * A limb's planted foot and its side.
 */
interface IDisturbanceFoot {
  foot: ReturnType<typeof AutoMovieEnginePhysicalSupportSole.prepareFoot>;
  side: ReturnType<typeof AutoMovieEnginePhysicalSupportSole.prepareSide>;
}

/*
 * An edge of a convex floor polygon: its start, its direction and its squared
 * length.
 */
interface IFloorEdge {
  a: IAutoMovieVector3;
  dx: number;
  dz: number;
  denominator: number;
}

/*
 * A convex floor polygon's edges, in order.
 */
function prepareFloorEdges(
  polygon: readonly IAutoMovieVector3[],
): IFloorEdge[] {
  return polygon.map((a: IAutoMovieVector3, i: number): IFloorEdge => {
    const b: IAutoMovieVector3 = polygon[(i + 1) % polygon.length]!;
    const dx: number = b.x - a.x;
    const dz: number = b.z - a.z;
    return { a, dx, dz, denominator: dx * dx + dz * dz };
  });
}

/*
 * Prepare how far a support lies across the supports' centroid from another: the
 * cosine between their horizontal offsets from it.
 */
function prepareAcross(
  chosen: IAutoMoviePhysicalSupportPatch,
  centroid: IAutoMovieVector3,
): (other: IAutoMoviePhysicalSupportPatch) => number {
  const a: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    chosen.position,
    centroid,
  );
  const length: number = Math.hypot(a.x, a.z);
  return (other: IAutoMoviePhysicalSupportPatch): number => {
    const b: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      other.position,
      centroid,
    );
    const lengths: number = length * Math.hypot(b.x, b.z);
    return lengths > 0 ? (a.x * b.x + a.z * b.z) / lengths : 1;
  };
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
function prepareCopRows(
  safeDistance: number,
): (
  support: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
  feedForwardCop: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
) => AutoMovieEnginePhysics.ISolveDenseActiveSetRow[] {
  return (
    support: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
    feedForwardCop: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
  ): AutoMovieEnginePhysics.ISolveDenseActiveSetRow[] => {
    const hull: AutoMovieEnginePhysicalPlanarPolygon.IPoint[] = AutoMovieEnginePhysicalPlanarPolygon.hull(
      support,
    );
    if (hull.length === 0) return [];
    return AutoMovieEnginePhysicalPlanarPolygon.rows(AutoMovieEnginePhysicalPlanarPolygon.shrink(hull, safeDistance)).map(
      (row: {
        a: [number, number];
        b: number;
      }): AutoMovieEnginePhysics.ISolveDenseActiveSetRow => ({
        a: [row.a[0], row.a[1], 0, 0],
        b:
          row.b -
          row.a[0] * feedForwardCop.x -
          row.a[1] * feedForwardCop.y,
      }),
    );
  };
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
  const [[m00, m01], [m10, m11]] = maximum.transform;
  return [
    { a: [m00, m01, m00, m01], b: x },
    { a: [m10, m11, m10, m11], b: y },
    { a: [-m00, -m01, -m00, -m01], b: x },
    { a: [-m10, -m11, -m10, -m11], b: y },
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
function prepareRateRows(
  dt: number,
): (
  limit: number,
  total: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
) => AutoMovieEnginePhysics.ISolveDenseActiveSetRow[] {
  return (
    limit: number,
    total: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
  ): AutoMovieEnginePhysics.ISolveDenseActiveSetRow[] => {
    if (limit === Infinity) return [];
    const step: number = dt * limit;
    return [
      { a: [1, 0, 1, 0], b: total.x + step },
      { a: [0, 1, 0, 1], b: total.y + step },
      { a: [-1, 0, -1, 0], b: -(total.x - step) },
      { a: [0, -1, 0, -1], b: -(total.y - step) },
    ];
  };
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
 * The program's quadratic and linear terms.
 */
interface IProgramTerms {
  quadratic: number[][];
  linear: number[];
}

/*
 * The program with a 2 x 2 block added into the 4 x 4 matrix at a row and column.
 */
function withBlock(
  terms: IProgramTerms,
  row: number,
  column: number,
  block: AutoMovieEnginePhysicalBalanceTypes.IIcpControllerQpMatrix,
): IProgramTerms {
  return {
    quadratic: terms.quadratic.map((line: number[], i: number): number[] =>
      i < row || i >= row + 2
        ? line
        : line.map((value: number, j: number): number =>
            j < column || j >= column + 2
              ? value
              : value + block[i - row]![j - column]!,
          ),
    ),
    linear: terms.linear,
  };
}

/*
 * Prepare (x - o)^T w (x - o) on the variable pair at an index
 * (`computeQuadraticTask` l.182-192): w on the block's diagonal, w o into the
 * linear term.
 * Returns: The program with the task's terms added, from its objective.
 */
function prepareQuadraticTask(
  index: number,
  weight: number,
): (
  terms: IProgramTerms,
  objective: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
) => IProgramTerms {
  const block: AutoMovieEnginePhysicalBalanceTypes.IIcpControllerQpMatrix =
    diagonal(weight);
  return (
    terms: IProgramTerms,
    objective: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
  ): IProgramTerms => ({
    quadratic: withBlock(terms, index, index, block).quadratic,
    linear: terms.linear.map((value: number, i: number): number =>
      i === index
        ? value + weight * objective.x
        : i === index + 1
          ? value + weight * objective.y
          : value,
    ),
  });
}

/*
 * The program with a task input's terms added (`submitDynamicsTask` l.271-280).
 */
function submitted(terms: IProgramTerms, task: IProgramTerms): IProgramTerms {
  return {
    quadratic: terms.quadratic.map((line: number[], i: number): number[] =>
      line.map(
        (value: number, j: number): number => value + task.quadratic[i]![j]!,
      ),
    ),
    linear: terms.linear.map(
      (value: number, i: number): number => value + task.linear[i]!,
    ),
  };
}

/*
 * A planted foot.
 */
type Foot = AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot;

/*
 * One closed-form piece of the response.
 */
type IPiece = AutoMovieEnginePhysicalDisturbanceFollow.IPreparedPiece;

/*
 * One swing foot's cubic.
 */
type ISwing = AutoMovieEnginePhysicalDisturbanceFollow.ISwing;
