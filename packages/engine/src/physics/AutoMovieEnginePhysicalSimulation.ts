import type {
  IAutoMovieAuditPhysicalOutcomes,
  IAutoMovieContactReceipt,
  IAutoMoviePerformanceMode,
  IAutoMoviePhysicalControllerCheckpoint,
  IAutoMoviePhysicalCoupledTargetFit,
  IAutoMoviePhysicalFrame,
  IAutoMoviePhysicalHandoff,
  IAutoMoviePhysicalOwnershipEvent,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSimulation,
  IAutoMoviePhysicalSimulationInput,
  IAutoMoviePhysicsCache,
  IAutoMovieProjectPhysicalTargets,
  IAutoMovieRigidTransform,
  IAutoMovieSamplePhysicalTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEnginePhysicalGeometry } from "./AutoMovieEnginePhysicalGeometry";
import { AutoMovieEnginePhysicalSpanContacts } from "./AutoMovieEnginePhysicalSpanContacts";
import { AutoMovieEnginePhysicalSpanPose } from "./AutoMovieEnginePhysicalSpanPose";
import { AutoMovieEnginePhysicalStepPlanner } from "./AutoMovieEnginePhysicalStepPlanner";
import { AutoMovieEnginePhysicalTargetInterval } from "./AutoMovieEnginePhysicalTargetInterval";
import { AutoMovieEnginePhysicalTracking } from "./AutoMovieEnginePhysicalTracking";
import { AutoMovieEnginePhysics } from "./AutoMovieEnginePhysics";
import { AutoMovieEnginePhysicsCache } from "./AutoMovieEnginePhysicsCache";
import { AutoMovieEngineXpbdArticulation } from "./AutoMovieEngineXpbdArticulation";
import type { AutoMovieEngineXpbdBody } from "./AutoMovieEngineXpbdBody";
import type { AutoMovieEngineXpbdWorld } from "./AutoMovieEngineXpbdWorld";
import type {
  IAutoMovieEnginePhysicalBinding,
} from "./IAutoMovieEnginePhysicalBinding";
import type { IAutoMovieEnginePhysicalSimulationCheckpointCapture } from "./IAutoMovieEnginePhysicalSimulationCheckpointCapture";
import { admitPhysicalBody } from "../internal/physical-simulation/admitPhysicalBody";
import { admitPhysicalOutcomes } from "../internal/physical-outcomes/admitPhysicalOutcomes";
import { admitPhysicalSimulation } from "../internal/physical-simulation/admitPhysicalSimulation";
import { admitPhysicalTargets } from "../internal/physical-simulation/admitPhysicalTargets";
import { auditPhysicalOutcomes } from "../internal/physical-outcomes/auditPhysicalOutcomes";
import { bindPhysicalWorld } from "../internal/physical-simulation/bindPhysicalWorld";
import { capturePhysicalSimulationCheckpoint } from "../internal/physical-checkpoint/capturePhysicalSimulationCheckpoint";
import { checkpointPhysicalSimulation } from "../internal/physical-checkpoint/checkpointPhysicalSimulation";
import { computePhysicalKinematicFrames } from "../internal/physical-simulation/computePhysicalKinematicFrames";
import { hasPhysicalHandoff } from "../internal/physical-simulation/hasPhysicalHandoff";
import { isPhysicalActuatorChain } from "../internal/physical-contact-targets/isPhysicalActuatorChain";
import { physicalInputDigest } from "../internal/physical-playback/physicalInputDigest";
import { prepareAssertPhysicalReturnPath } from "../internal/physical-outcomes/prepareAssertPhysicalReturnPath";
import { prepareFitPhysicalWholeBodyTarget } from "../internal/physical-contact-tracking/prepareFitPhysicalWholeBodyTarget";
import { preparePhysicalCoupledTargetSchedule } from "../internal/physical-contact-tracking/preparePhysicalCoupledTargetSchedule";
import { preparePhysicalReleaseReceiptIndex } from "../internal/physical-contact-release/preparePhysicalReleaseReceiptIndex";
import { preparePhysicalSupportReceiptIndex } from "../internal/physical-balance/preparePhysicalSupportReceiptIndex";
import { preparePhysicalTargetSampler } from "../internal/physical-contact-targets/preparePhysicalTargetSampler";
import { prepareProjectPhysicalTargets } from "../internal/physical-simulation/prepareProjectPhysicalTargets";
import { prepareReadPhysicalFrame } from "../internal/physical-simulation/prepareReadPhysicalFrame";
import { prepareReadPhysicalScene } from "../internal/physical-simulation/prepareReadPhysicalScene";
import {
  prepareSamplePhysicalAuthoredTargets,
} from "../internal/physical-contact-targets/prepareSamplePhysicalAuthoredTargets";
import { prepareSeedPhysicalChainTarget } from "../internal/physical-simulation/prepareSeedPhysicalChainTarget";
import { prepareTrackPhysicalWorld } from "../internal/physical-simulation/prepareTrackPhysicalWorld";
import {
  resolvePhysicalPerformanceMode,
} from "../internal/physical-simulation/resolvePhysicalPerformanceMode";
import { restorePhysicalSimulationCheckpoint } from "../internal/physical-checkpoint/restorePhysicalSimulationCheckpoint";
import { prepareSamplePhysicalOwnership } from "../internal/physical-playback/prepareSamplePhysicalOwnership";
import type { IPhysicalSettlingContext } from "../internal/physical-settling/IPhysicalSettlingContext";
import { preparePhysicalSettle } from "../internal/physical-settling/preparePhysicalSettle";
import { preparePhysicalSettledHold } from "../internal/physical-settling/preparePhysicalSettledHold";
import { preparePhysicalSettledMembership } from "../internal/physical-settling/preparePhysicalSettledMembership";
import { preparePhysicalSettledReach } from "../internal/physical-settling/preparePhysicalSettledReach";
import { preparePhysicalWake } from "../internal/physical-settling/preparePhysicalWake";
import { restorePhysicalSettledBodies } from "../internal/physical-settling/restorePhysicalSettledBodies";
import { yieldPhysicalSimulation } from "../internal/physical-simulation/yieldPhysicalSimulation";

/**
 * Precompute fixed-step physics, then replay by time. Inputs are sampled bytes,
 * not callbacks hidden behind a cache key. The run steps its own in-house
 * extended position-based dynamics world, which lives only for the run. A late
 * edit reuses a checkpoint only after every earlier input matches; changed
 * geometry, solver settings or modes require a complete restart.
 */
export class AutoMovieEnginePhysicalSimulation {
  /**
   * Admit one body's declared controller policy independently of its sampled
   * target population.
   */
  public static admitBody(
    input: IAutoMoviePhysicalSimulationInput.IInput,
    body: IAutoMoviePhysicalSimulationInput.IBody,
  ): void {
    admitPhysicalBody(input, body);
  }

  /**
   * Admit complete populations, floor dimensions and work budgets before
   * identity or world allocation.
   */
  public static admit(input: IAutoMoviePhysicalSimulationInput.IInput): void {
    admitPhysicalSimulation(input);
  }

  /**
   * Admit every sampled ownership, effort and world pose before target fitting
   * or native allocation.
   */
  public static admitTargets(
    input: IAutoMoviePhysicalSimulationInput.IInput,
    body: IAutoMoviePhysicalSimulationInput.IBody,
  ): void {
    admitPhysicalTargets(input, body);
  }

  /**
   * Prepare a bound world to reject an obstructed C1 return, read at a tick and
   * its phase before advancing native bodies. This checks
   * the complete next kinematic articulation against current dynamic receivers,
   * the floor, admitted self pairs and fixed pivots. It is a discrete path
   * admission, not a continuous collision or dynamically feasible control
   * certificate.
   */
  public static prepareAssertReturnPath(
    input: IAutoMoviePhysicalSimulationInput.IInput,
    bound: IAutoMovieEnginePhysicalBinding,
  ): (tick: number, phase: "before" | "after") => void {
    return prepareAssertPhysicalReturnPath(input, bound);
  }

  /**
   * Create the world's bodies, colliders and joints for every admitted body, or
   * reconnect a restored world's in creation order. A segment is dynamic when
   * its first target selects it, kinematic otherwise; it carries the profile's
   * mass properties. A compliant material's shape is a sensor with a solid
   * inner core eroded by its maximum compression. The floor is a stationary
   * kinematic box with friction 0.7.
   */
  public static bindWorld(
    world: AutoMovieEngineXpbdWorld,
    input: IAutoMoviePhysicalSimulationInput.IInput,
    restored: boolean,
  ): IAutoMovieEnginePhysicalBinding {
    return bindPhysicalWorld(world, input, restored);
  }

  /**
   * Keep, after one completed fixed step, everything a later edit resumes from
   * (`restorePhysicalSimulationCheckpoint` reads it back): the native world's
   * snapshot, the controller's contact and target state and the balance
   * controller's recovery state, each under the step in the cache.
   *
   * The contact ledger itself is not copied: the controller record keeps its
   * length and, for each episode still open, its metadata and the count of its
   * samples so far, so samples the episode gains later never reach a resumed
   * run. Plans, handoffs and recovery state are cloned, so later steps cannot
   * change them; the sets and lists are copied into new arrays.
   *
   * @param input The run's cache, written; its world and binding after the
   *   step; the open contact episodes, read; and the completed step.
   */
  public static captureCheckpoint(
    input: IAutoMovieEnginePhysicalSimulationCheckpointCapture,
  ): void {
    capturePhysicalSimulationCheckpoint(input);
  }

  /**
   * An unchanged prefix is established from actual data, never from an
   * edit-time assertion.
   */
  public static checkpoint(
    input: IAutoMoviePhysicalSimulationInput.IInput,
    previous?: IAutoMoviePhysicalSimulation,
  ): number {
    return checkpointPhysicalSimulation(input, previous);
  }

  /**
   * Prepare a whole articulated body, read for its fit to one endpoint goal
   * while a support segment stays held, turning only about its contact.
   *
   * The tree is held from the support ({@link rerootPhysicalProfile}), and a
   * virtual base hinges onto it at the contact point about the contact normal
   * within the declared turn, so the old root (a pelvis) rotates, tilts and
   * translates through the support chain's own joints while the reaching chain
   * reaches. Every coordinate stays inside its own declared ROM, the contact
   * point never moves, and the bounded articulation solver
   * ({@link solvePhysicalArticulationTargets}) accepts only residual decreases.
   * The residual is the goal point's world error in metres and, when an
   * approach is declared, the weighted difference between the endpoint's local
   * direction carried to world and the approach direction.
   *
   * @param fixed The body's profile, chain and support, and the solve's budget.
   * @returns A reader of the world poses of every original segment, and the
   *   residual report, from the targets, the goal and the contact.
   */
  public static prepareFitWholeBodyTarget(
    fixed: Parameters<typeof prepareFitPhysicalWholeBodyTarget>[0],
  ): ReturnType<typeof prepareFitPhysicalWholeBodyTarget> {
    return prepareFitPhysicalWholeBodyTarget(fixed);
  }

  /**
   * Inspect run-owned transitions by segment.
   */
  public static hasHandoff(
    transitions:
      | readonly (IAutoMoviePhysicalHandoff | undefined)[]
      | undefined,
  ): boolean {
    return hasPhysicalHandoff(transitions);
  }

  /**
   * Relationship fitting must own a real contiguous path with at least one
   * articulated joint.
   */
  public static isActuatorChain(
    profile: IAutoMoviePhysicalProfile,
    chain: readonly string[],
    source: string,
  ): boolean {
    return isPhysicalActuatorChain(profile, chain, source);
  }

  /**
   * Hash every admitted sampled value without retaining one film-sized JSON
   * string.
   */
  public static inputDigest(
    input: IAutoMoviePhysicalSimulationInput.IInput,
  ): string {
    return physicalInputDigest(input);
  }

  /**
   * Compile one interval's motion coefficients. Scalar checks retain direct
   * callers' mutable-transform semantics; returned vectors are independently
   * owned.
   */
  public static prepareTargetSampler(
    before: IAutoMovieRigidTransform,
    after: IAutoMovieRigidTransform,
    rate: number,
  ): (ratio: number) => IAutoMovieSamplePhysicalTarget.IResult {
    return preparePhysicalTargetSampler(before, after, rate);
  }

  /**
   * Prepare a profile to convert authored placements into its declared
   * fixed-pivot physical tree. Preserve root placement and requested parent-relative rotations, project
   * every native angular coordinate, then reconstruct coincident anchors in
   * parent order. Report the largest translation and angular adjustment so an
   * author can detect a physical approximation that changes the intended pose.
   * This operates on motor goals only, never on a simulated or displayed
   * frame.
   */
  public static prepareProjectTargets(
    profile: IAutoMoviePhysicalProfile,
  ): (
    authored: Readonly<Record<string, IAutoMovieRigidTransform>>,
  ) => IAutoMovieProjectPhysicalTargets.IResult {
    return prepareProjectPhysicalTargets(profile);
  }

  /**
   * Prepare a bound world for copies of its display state, without retaining
   * solver bodies or changing solver order.
   */
  public static prepareReadFrame(
    bound: IAutoMovieEnginePhysicalBinding,
  ): (t: number) => IAutoMoviePhysicalFrame {
    return prepareReadPhysicalFrame(bound);
  }

  /**
   * Prepare a bound world for one simultaneous native scene per controller tick.
   * A later ownership write refreshes only its body's changed transforms, the
   * body given by its place in the input, preserving snapshots already retained
   * by fitted plans.
   */
  public static prepareReadScene(
    bound: IAutoMovieEnginePhysicalBinding,
  ): ReturnType<typeof prepareReadPhysicalScene> {
    return prepareReadPhysicalScene(bound);
  }

  /**
   * Resolve an explicit scene policy and optional body override without
   * content-name defaults.
   */
  public static resolvePerformanceMode(
    scene: IAutoMoviePerformanceMode,
    body?: IAutoMoviePerformanceMode,
  ): IAutoMoviePerformanceMode {
    return resolvePhysicalPerformanceMode(scene, body);
  }

  /**
   * Restore the complete solver and causal prefix selected by sampled-input
   * equivalence.
   *
   * The caller selects an equivalent completed cached interval and supplies
   * empty destination collections. Frames and completed receipts remain
   * borrowed; snapshot bytes, controller state and diagnostics are copied. A
   * copy failure leaves a partial destination that the failed run must discard,
   * but builds no world. A successful return hands the caller its world.
   */
  public static restoreCheckpoint(
    input: IAutoMoviePhysicalSimulationInput.IInput,
    previous: IAutoMoviePhysicalSimulation | undefined,
    cache: IAutoMoviePhysicsCache,
    start: number,
    diagnostics: IAutoMoviePhysicalSimulationInput.IDiagnostic[],
  ): AutoMovieEngineXpbdWorld {
    return restorePhysicalSimulationCheckpoint(
      input,
      previous,
      cache,
      start,
      diagnostics,
    );
  }

  /**
   * Prepare a body for its authored goals, read at a target's interval and then
   * at a second of it, reusing admitted interval coefficients while retaining
   * the original authored interpolation clock and rate arithmetic.
   */
  public static prepareSampleAuthoredTargets(
    body: IAutoMoviePhysicalSimulationInput.IBody,
    rate: number,
  ): (
    target: IAutoMoviePhysicalSimulationInput.ITarget,
    step: number,
  ) => (t: number) => Record<string, IAutoMovieSamplePhysicalTarget.IResult> {
    return prepareSamplePhysicalAuthoredTargets(body, rate);
  }

  /**
   * Prepare the last causal native authority change of a segment, read at any
   * time. Live caches and solver-free archives share this exact arbitrary-time
   * selection; no authored clock reconstructs contact activation or return
   * completion.
   */
  public static prepareSampleOwnership(
    events: readonly IAutoMoviePhysicalOwnershipEvent[],
    duration: number,
  ): (
    body: string,
    bone: string,
  ) => (t: number) => IAutoMoviePhysicalOwnershipEvent["kind"] {
    return prepareSamplePhysicalOwnership(
      events,
      duration,
    );
  }

  /**
   * Prepare a chain for the seed of its straight singularity with the shared
   * triangle solver, through bounded coordinates only.
   */
  public static prepareSeedChainTarget(
    fixed: Parameters<typeof prepareSeedPhysicalChainTarget>[0],
  ): ReturnType<typeof prepareSeedPhysicalChainTarget> {
    return prepareSeedPhysicalChainTarget(fixed);
  }

  /**
   * Prepare a bound world for bounded PD forces and equal-opposite joint torques
   * before the fixed step, read at a step and then at its substeps.
   */
  public static prepareTrackWorld(
    world: AutoMovieEngineXpbdWorld,
    input: IAutoMoviePhysicalSimulationInput.IInput,
    bound: IAutoMovieEnginePhysicalBinding,
  ): ReturnType<typeof prepareTrackPhysicalWorld> {
    return prepareTrackPhysicalWorld(world, input, bound);
  }

  /**
   * Observe completed work and cooperatively release the host at the declared
   * interval.
   */
  public static yield(
    step: number,
    total: number,
    yieldEvery: number,
    signal?: AbortSignal,
    progress?: (completed: number, count: number) => void,
  ): Promise<void> {
    return yieldPhysicalSimulation(step, total, yieldEvery, signal, progress);
  }

  /*
   * Own the immutable input snapshot needed to verify checkpoint equivalence.
   */
  private constructor(
    /*
     * Owned sampled inputs establishing checkpoint equivalence.
     */
    public readonly input: IAutoMoviePhysicalSimulationInput.IInput,
    /*
     * Complete replay state.
     */
    public readonly cache: IAutoMoviePhysicsCache,
    /*
     * Fixed steps performed by this run.
     */
    public readonly recomputedSteps: number,
    /*
     * Pre-solve PD demands exceeding the enforced motor torque cap.
     */
    public readonly tracking: IAutoMoviePhysicalSimulationInput.IDiagnostic[],
    /*
     * Converged coupled-group target fits by output step and group id; omitted
     * when no target declares a group.
     */
    public readonly coupledTargetFits?: IAutoMoviePhysicalCoupledTargetFit.ISeries,
  ) {
    // The completed run owns the frozen forecasts exposed by tracking.
    for (const entry of tracking) {
      Object.freeze(entry.saturated);
      Object.freeze(entry);
    }
    Object.freeze(tracking);
    this.trackingAt = AutoMovieEnginePhysicalTracking.prepareSample(
      input,
      cache,
      tracking,
    );
  }

  /**
   * Measure authored-relative joint errors at local film seconds.
   *
   * Errors are shortest relative-rotation distances in radians. Saturation
   * lists are the last completed step's pre-solve torque-cap forecasts, not
   * measured motor impulses. Invalid time is rejected by cache.at.
   */
  public readonly trackingAt: (
    t: number,
  ) => IAutoMoviePhysicalSimulationInput.IDiagnostic[];

  /**
   * Admit an owned snapshot and identify its complete sampled input.
   *
   * Clones the input, supplies the same defaults as compute and rejects invalid
   * physical settings/targets before hashing. The digest includes cache policy
   * and solver-version identity; this path builds no solver world.
   */
  public static identity(
    input: IAutoMoviePhysicalSimulationInput.IInput,
  ): string {
    return physicalInputDigest(this.admitted(input).owned);
  }

  /**
   * Admit authored contact and fall promises before evaluating outcome
   * promises.
   */
  public static admitOutcomes(
    input: IAutoMovieAuditPhysicalOutcomes.IInput,
  ): void {
    admitPhysicalOutcomes(input);
  }

  /** Audit authored outcomes against supplied contact and fall observations. */
  public static auditOutcomes(
    input: IAutoMovieAuditPhysicalOutcomes.IInput,
  ): IAutoMovieAuditPhysicalOutcomes.IFinding[] {
    return auditPhysicalOutcomes(input);
  }

  /*
   * All identity callers and actual runs use exactly the same owned defaults
   * and admission, including the coupled-group schedule.
   */
  private static admitted(
    input: IAutoMoviePhysicalSimulationInput.IInput,
  ): IAdmittedResult {
    const given: IAutoMoviePhysicalSimulationInput.IInput =
      structuredClone(input);
    const contactTolerance: number = given.contactTolerance ?? 0.0001;
    const owned: IAutoMoviePhysicalSimulationInput.IInput = {
      ...given,
      substeps: given.substeps ?? 16,
      contactTolerance,
      contactFrequency: given.contactFrequency ?? 240,
      settleDuration: given.settleDuration ?? 0.5,
      bodies: given.bodies.map(
        (
          body: IAutoMoviePhysicalSimulationInput.IBody,
        ): IAutoMoviePhysicalSimulationInput.IBody => ({
          ...body,
          maximumBindings: body.maximumBindings ?? 16,
          handoffDuration: body.handoffDuration ?? 0.2,
          handoffLimits: body.handoffLimits ?? {
            maximumLinearError: contactTolerance,
            maximumJointViolation: 64 * Number.EPSILON,
          },
        }),
      ),
    };
    admitPhysicalSimulation(owned);
    return { owned, schedule: preparePhysicalCoupledTargetSchedule(owned) };
  }

  /**
   * Compute or resume a complete film from an admitted input snapshot.
   *
   * An equal full identity returns previous unchanged. Otherwise a compatible
   * unchanged prefix can resume from a solver/controller/balance checkpoint;
   * fully kinematic inputs generate frames without a dynamics world. Progress
   * reports completed intervals synchronously. Cancellation or an error rejects
   * rather than returning a partial successful performance. Each declared
   * coupled group fits its members against one snapshot. The result keeps every
   * converged report, and a resumed run keeps the reports of its reused prefix.
   * A failed group throws its typed error.
   */
  public static async compute(
    input: IAutoMoviePhysicalSimulationInput.IInput,
    previous?: IAutoMoviePhysicalSimulation,
    signal?: AbortSignal,
    progress?: (completed: number, total: number) => void,
  ): Promise<IAutoMoviePhysicalSimulation> {
    signal?.throwIfAborted();
    const {
      owned,
      schedule,
    }: ReturnType<typeof AutoMovieEnginePhysicalSimulation.admitted> =
      this.admitted(input);
    const identity: string = physicalInputDigest(owned);
    if (
      previous?.cache.protocol === AutoMovieEnginePhysicsCache.protocol &&
      previous.cache.identity === identity
    ) {
      progress?.(
        Math.round(owned.duration * owned.rate),
        Math.round(owned.duration * owned.rate),
      );
      signal?.throwIfAborted();
      return previous;
    }
    const cache: AutoMovieEnginePhysicsCache = new AutoMovieEnginePhysicsCache(
      identity,
      owned.rate,
      owned.duration,
    );
    const count: number = Math.round(owned.duration * owned.rate);

    // Every authored blow is known before the run, so a resumed run lists the
    // same ones; the solver applies each at its step's first substep.
    const pushed = new Set<string>();
    for (const impulse of owned.impulses)
      if (
        impulse.step <= count &&
        AutoMovieEngineVector3.length(impulse.impulse) > 0
      ) {
        pushed.add(impulse.body);
        cache.impulses.push({
          body: impulse.body,
          time: (impulse.step - 1) / owned.rate,
        });
      }
    const diagnostics: IAutoMoviePhysicalSimulationInput.IDiagnostic[] = [];

    // A refit later in the same step replaces that step's report.
    const coupling:
      | IAutoMovieEnginePhysicalBinding.ICoupledTargetRun
      | undefined = schedule && { schedule, fits: [] };

    // A fully kinematic film constructs no dynamics world and takes no solver steps.
    const simulated: number = owned.bodies.reduce(
      (total: number, body: IAutoMoviePhysicalSimulationInput.IBody): number =>
        total + (body.mode.kind === "kinematic" ? 0 : 1),
      0,
    );
    if (simulated === 0) {
      await computePhysicalKinematicFrames(
        owned,
        cache,
        signal,
        progress,
        coupling,
      );
      return new AutoMovieEnginePhysicalSimulation(
        owned,
        cache,
        0,
        diagnostics,
        coupling?.fits,
      );
    }
    {
      const kept: number = checkpointPhysicalSimulation(owned, previous);
      // A run from this solver already carries the current policy's identity.
      // For a supplied structural run, prove it before borrowing any prefix.
      const start: number =
        kept > 0 &&
        !(previous instanceof AutoMovieEnginePhysicalSimulation) &&
        previous!.cache.identity !== physicalInputDigest(previous!.input)
          ? 0
          : kept;
      const plan: AutoMovieEnginePhysicalStepPlanner.IResult =
        AutoMovieEnginePhysicalStepPlanner.plan(
          start,
          count,
          owned.checkpointEvery,
        );

      const world: AutoMovieEngineXpbdWorld =
        restorePhysicalSimulationCheckpoint(
          owned,
          previous,
          cache,
          start,
          diagnostics,
        );
      const bound: IAutoMovieEnginePhysicalBinding = bindPhysicalWorld(
        world,
        owned,
        start > 0,
      );
      const bodyPlaces = new Map(
        bound.ids.map((id, index) => [id, index] as const),
      );
      bound.coupling = coupling;

      // The equal prefix keeps the reports of its completed steps.
      if (coupling && start > 0)
        for (const [step, reports] of (
          previous!.coupledTargetFits ?? []
        ).entries())
          if (step <= start && reports) coupling.fits[step] = [...reports];
      if (start === 0) cache.ownership.push(...bound.ownership);
      bound.ownership = cache.ownership;
      bound.supportWrenches = cache.supportWrenches;
      const resumed: IAutoMoviePhysicalControllerCheckpoint | undefined =
        previous?.cache.controllerCheckpoints[start];
      if (start > 0)
        for (const [id, state] of Object.entries(resumed!.handoffs ?? {})) {
          const body: number = bodyPlaces.get(id)!;
          bound.handoffs[body] = bound.bones[body]!.map(
            (bone: string): IAutoMoviePhysicalHandoff | undefined =>
              Object.hasOwn(state, bone) ? structuredClone(state[bone]) : undefined,
          );
        }
      if (start > 0)
        for (const id of resumed!.released ?? [])
          bound.released[bodyPlaces.get(id)!] = true;
      if (start > 0)
        for (const [id, planned] of Object.entries(
          resumed!.contactTargets ??
            {},
        ))
          bound.contactTargets[bodyPlaces.get(id)!] =
            AutoMovieEnginePhysicalTargetInterval.prepare(
              structuredClone(planned),
              owned.rate,
            );
      if (start > 0)
        for (const [id, planned] of Object.entries(
          resumed!.balanceTargets ??
            {},
        ))
          bound.planned[bodyPlaces.get(id)!] =
            AutoMovieEnginePhysicalTargetInterval.prepare(
              structuredClone(planned),
              owned.rate,
            );
      if (start > 0)
        for (const [id, planned] of Object.entries(
          resumed!.supportTargets ??
            {},
        ))
          bound.supportPlanned[bodyPlaces.get(id)!] =
            AutoMovieEnginePhysicalTargetInterval.prepare(
              structuredClone(planned),
              owned.rate,
            );
      if (start > 0)
        for (const [id, started, handed] of resumed!.spanPlayback ?? []) {
          const recorded = cache.recovery[id]?.span;
          if (recorded !== undefined)
            bound.spans[bodyPlaces.get(id)!] =
              AutoMovieEnginePhysicalSpanPose.prepareEntry(recorded, started, handed);
        }
      if (
        bound.handoffs.some(hasPhysicalHandoff) ||
        owned.bodies.some(
          (body: IAutoMoviePhysicalSimulationInput.IBody): boolean =>
            !!body.selfAvoidance ||
            // A stated push can play a balance span with authored ownership,
            // even when every declared target leaves ownership unchanged.
            (body.mode.kind !== "kinematic" &&
              body.balance !== undefined &&
              pushed.has(body.id)) ||
            body.targets.some(
              (target: IAutoMoviePhysicalSimulationInput.ITarget): boolean =>
                !!target.bindings?.length ||
                !!target.pointBounds?.length ||
                target.coupledGroup !== undefined ||
                target.dynamicSegments !== undefined,
            ),
        )
      )
        bound.geometry ??= await AutoMovieEnginePhysicalGeometry.prepare();
      if (start > 0)
        for (const id of resumed!.contactReleased ?? []) {
          const at: number = bodyPlaces.get(id) ?? -1;
          if (at < 0) {
            if (!bound.contactReleaseOrder.includes(id))
              bound.contactReleaseOrder.push(id);
          } else if (bound.contactReleased[at] === false) {
            bound.contactReleased[at] = true;
            bound.contactReleaseOrder.push(at);
          }
        }
      const membership: ReturnType<typeof preparePhysicalSettledMembership> =
        preparePhysicalSettledMembership(bound);
      if (start > 0)
        restorePhysicalSettledBodies(
          bound,
          resumed!,
          membership,
        );
      await yieldPhysicalSimulation(
        start,
        count,
        owned.yieldEvery,
        signal,
        progress,
      );
      world.timestep = 1 / (owned.rate * owned.substeps!);

      world.allowedError = owned.contactTolerance!;
      world.contactFrequency = owned.contactFrequency!;
      const readFrame: (t: number) => IAutoMoviePhysicalFrame =
        prepareReadPhysicalFrame(bound, bound.settled);
      if (start === 0) {
        cache.frames.push(readFrame(0));
        cache.checkpoints[0] = world.takeSnapshot();
      }
      const active: IAutoMovieContactReceipt[] = [];
      const filter: AutoMovieEngineXpbdWorld.Filter =
        AutoMovieEnginePhysics.preparePhysicalContactHooks(owned, bound);
      if (start > 0) {
        const state: IAutoMoviePhysicalControllerCheckpoint =
          cache.controllerCheckpoints[start]!;
        const contacts = new Map(
          cache.contacts.map((receipt) => [receipt.id, receipt] as const),
        );
        for (const [, id] of state.active) active.push(contacts.get(id)!);
        const softened = new Map(state.softened);
        for (const [at, body] of bound.ids.entries())
          for (const [segment, bone] of bound.bones[at]!.entries()) {
            const until = softened.get(`${body}/${bone}`);
            if (until !== undefined) bound.segments[at]![segment]!.softened = until;
          }
      }
      const releaseIndex: ReturnType<typeof preparePhysicalReleaseReceiptIndex> =
        preparePhysicalReleaseReceiptIndex(owned.bodies, cache.contacts);
      const settling: IPhysicalSettlingContext = {
        world,
        input: owned,
        bound,
        membership,
        contacts: cache.contacts,
        prepareReleaseSampler: releaseIndex?.prepare,
        recovery: cache.recovery,
      };
      let solved: number = 0;
      const blows: IBlow[][] = [];
      for (const impulse of owned.impulses) {
        if (Number.isSafeInteger(impulse.step)) {
          const at: number = bodyPlaces.get(impulse.body)!;
          const body: IAutoMoviePhysicalSimulationInput.IBody =
            owned.bodies[at]!;
          (blows[impulse.step] ??= []).push({
            struck:
              bound.segments[at]![bound.bones[at]!.indexOf(impulse.bone)]!,
            point: impulse.point,
            impulse: AutoMovieEngineVector3.scale(
              impulse.impulse,
              body.mode.kind === "exaggerated" ? body.mode.impulse : 1,
            ),
            softens: AutoMovieEngineVector3.length(impulse.impulse) > 0,
            complianceSeconds: body.complianceDuration,
          });
        }
      }
      const floored: readonly IFloored[] = owned.bodies.flatMap(
        (
          body: IAutoMoviePhysicalSimulationInput.IBody,
          at: number,
        ): IFloored[] =>
          body.profile.segments.map(
            (segment, index: number): IFloored => ({
              rigid: bound.segments[at]![index]!,
              inside: segment.shapes.map(
                (
                  shape: (typeof segment.shapes)[number],
                ): ((pose: IAutoMovieRigidTransform) => boolean) =>
                  AutoMovieEnginePhysics.prepareInPhysicalFloorBounds(
                    shape,
                    owned.floorBounds,
                  ),
              ),
              name: `${body.id}/${segment.bone}`,
            }),
          ),
      );
      const wake: ReturnType<typeof preparePhysicalWake> =
        preparePhysicalWake(settling);
      const reach: () => void = preparePhysicalSettledReach(settling);
      const settle: ReturnType<typeof preparePhysicalSettle> =
        preparePhysicalSettle(settling);
      const hold: ReturnType<typeof preparePhysicalSettledHold> =
        preparePhysicalSettledHold(bound);
      const supportedBodies: Set<string> = new Set(
        owned.bodies
          .filter((body): boolean =>
            (body.balance?.pattern.limbs.length ?? 0) > 0 ||
            (body.supportTracking?.pattern.limbs.length ?? 0) > 0,
          )
          .map((body): string => body.id),
      );
      const supportIndex: ReturnType<typeof preparePhysicalSupportReceiptIndex> | undefined =
        supportedBodies.size === 0
          ? undefined
          : preparePhysicalSupportReceiptIndex(
              supportedBodies,
              cache.contacts,
              start / owned.rate,
              world.timestep,
            );
      const track: ReturnType<typeof prepareTrackPhysicalWorld> =
        prepareTrackPhysicalWorld(
          world,
          owned,
          bound,
          supportIndex?.read,
          releaseIndex?.prepare,
        );
      let assertReturnPath: ReturnType<typeof prepareAssertPhysicalReturnPath> | undefined;
      const strike: ReturnType<
        typeof AutoMovieEngineXpbdArticulation.prepareImpulse
      > = AutoMovieEngineXpbdArticulation.prepareImpulse(() => world.forest());
      // One broad-phase collection covers a frame step's substeps (Müller et
      // al. 2020, Algorithm 2); each substep still tests its own overlaps.
      const advance: (predicted?: () => void) => void =
        world.prepareStep(filter, owned.substeps!);
      const compliant: ReturnType<
        typeof AutoMovieEnginePhysics.prepareSolvePhysicalCompliantContacts
      > = AutoMovieEnginePhysics.prepareSolvePhysicalCompliantContacts(
        world,
        bound.surfaces,
        world.timestep,
      );
      const recordContact = AutoMovieEnginePhysics.prepareRecordPhysicalContact(
        bound.colliders,
      );
      const noteReceipt: ((receipt: IAutoMovieContactReceipt) => void) | undefined =
        supportIndex === undefined && releaseIndex === undefined
          ? undefined
          : (receipt): void => {
              supportIndex?.note(receipt, cache.contacts.length - 1);
              releaseIndex?.note(receipt);
            };
      const record: typeof recordContact = noteReceipt === undefined
        ? recordContact
        : (a, b, input): IAutoMovieContactReceipt => {
            const receipt: IAutoMovieContactReceipt = recordContact(a, b, input);
            noteReceipt(receipt);
            return receipt;
          };
      const collect: ReturnType<
        typeof AutoMovieEnginePhysics.prepareCollectPhysicalContacts
      > = AutoMovieEnginePhysics.prepareCollectPhysicalContacts(
        world,
        owned,
        bound,
        record,
      );
      const recordSpans: ReturnType<
        typeof AutoMovieEnginePhysicalSpanContacts.prepareRecord
      > = AutoMovieEnginePhysicalSpanContacts.prepareRecord(
        owned,
        bound,
        record,
      );
      const sampleDuration: number = 1 / owned.rate;
      const soften = new Map(
        owned.bodies.map((body, place) => [
          body.id,
          {
            seconds: body.complianceDuration,
            bones: new Map(
              bound.bones[place]!.map((bone, index) => [
                bone,
                bound.segments[place]![index]!,
              ]),
            ),
          },
        ]),
      );

      // The place of the plan's next checkpoint step, which increase.
      let next: number = 0;
      for (let step: number = start + 1; step <= count; step++) {
        signal?.throwIfAborted();
        // The step's own second; a substep's is `t`.
        const time: number = step / owned.rate;
        const blowsAtStep: readonly IBlow[] | undefined = blows[step];
        const trackStep: ReturnType<typeof track> = track(step);
        const found: IAutoMovieContactReceipt[] = [];
        let stepped: boolean = false;
        for (let substep: number = 1; substep <= owned.substeps!; substep++) {
          const tick: number = (step - 1) * owned.substeps! + substep;
          const t: number = tick / (owned.rate * owned.substeps!);
          wake(step, substep, t);

          // With every simulated body settled after the wake check, and no
          // kinematic body to follow its targets, nothing can move this
          // substep: the tracker and the solver rest and the held poses stand.
          // A kinematic body still moves, and the tracker drives it, but the
          // step then integrates no dynamic body unless the body wakes one
          // (`preparePhysicalSettledReach`), and only such a substep is
          // solved.
          if (membership.size === owned.bodies.length) continue;
          trackStep(diagnostics, cache.recovery, cache.contacts, t);
          if (assertReturnPath === undefined && bound.handoffs.some(hasPhysicalHandoff))
            assertReturnPath = prepareAssertPhysicalReturnPath(owned, bound);
          assertReturnPath?.(tick, "before");
          if (substep === 1 && blowsAtStep !== undefined)
            for (const blow of blowsAtStep) {
              // The blow acts through the struck body's whole articulation
              // (`AutoMovieEngineXpbdArticulation.prepareImpulse`).
              strike(blow.struck, blow.point, blow.impulse);
              if (blow.softens)
                blow.struck.softened = t + blow.complianceSeconds;
            }
          // Settled bodies the predicted poses reach wake before detection.
          advance(reach);
          if (membership.size < simulated) stepped = true;
          assertReturnPath?.(tick, "after");
          for (const { rigid, inside, name } of floored) {
            const pose: IAutoMovieRigidTransform = {
              position: rigid.translation(),
              rotation: rigid.rotation(),
            };
            if (
              inside.some(
                (within: (pose: IAutoMovieRigidTransform) => boolean): boolean =>
                  !within(pose),
              )
            )
              throw new Error(`Physical floor domain exceeded: ${name} at ${t}`);
          }
          for (const measured of compliant(t)) {
            record(measured.handle, measured.other, {
              ...measured,
              time,
              dt: sampleDuration,
              contacts: cache.contacts,
              active,
              found,
            });
          }
          collect(time, cache.contacts, active, found);
          recordSpans({
            recovery: cache.recovery,
            t,
            completed: time,
            step,
            contacts: cache.contacts,
            active,
            found,
          });
          for (const receipt of found) {
            if (receipt.a.body === "floor" || receipt.b.body === "floor")
              continue;
            for (const side of [receipt.a, receipt.b]) {
              const body = soften.get(side.body)!;
              body.bones.get(side.bone)!.softened = t + body.seconds;
            }
          }
        }
        if (stepped) solved++;
        const beforeHold: number = found.length;
        const members: ReadonlySet<IAutoMovieContactReceipt> = hold(
          active,
          found,
          time,
        );
        if (noteReceipt !== undefined)
          for (let at: number = beforeHold; at < found.length; at++)
            noteReceipt(found[at]!);
        // Compact the open receipts in place, in their order.
        let kept: number = 0;
        for (const receipt of active)
          if (members.has(receipt)) active[kept++] = receipt;
        active.length = kept;
        settle(step, time);
        cache.frames.push(readFrame(time));
        if (plan.snapshots[next] === step) {
          next++;
          AutoMovieEnginePhysicalSimulation.captureCheckpoint({
            cache,
            world,
            bound,
            active,
            step,
          });
        }
        if (step % owned.yieldEvery === 0 || step === count)
          await yieldPhysicalSimulation(
            step,
            count,
            owned.yieldEvery,
            signal,
            progress,
          );
      }
      return new AutoMovieEnginePhysicalSimulation(
        owned,
        cache,
        solved,
        diagnostics,
        coupling?.fits,
      );
    }
  }
}

/*
 * One authored blow, its segment and its impulse resolved.
 */
interface IBlow {
  struck: AutoMovieEngineXpbdBody;
  point: IAutoMovieVector3;
  impulse: IAutoMovieVector3;
  softens: boolean;
  complianceSeconds: number;
}

/*
 * One segment, whose shapes stay inside the floor's bounds.
 */
interface IFloored {
  rigid: AutoMovieEngineXpbdBody;
  inside: readonly ((pose: IAutoMovieRigidTransform) => boolean)[];
  name: string;
}

interface IAdmittedResult {
  owned: IAutoMoviePhysicalSimulationInput.IInput;
  schedule: IAutoMovieEnginePhysicalBinding.ICoupledTargetSchedule | undefined;
}
