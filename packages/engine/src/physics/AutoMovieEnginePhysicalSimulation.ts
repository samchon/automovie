import type {
  IAutoMovieEntry,
  IAutoMoviePhysicalControllerCheckpoint,
} from "@automovie/interface";
import {
  type IAutoMovieAuditPhysicalOutcomes,
  type IAutoMovieContactReceipt,
  type IAutoMovieFitPhysicalWholeBodyTarget,
  type IAutoMoviePerformanceMode,
  type IAutoMoviePhysicalCoupledTargetFit,
  type IAutoMoviePhysicalFrame,
  type IAutoMoviePhysicalHandoff,
  type IAutoMoviePhysicalOwnershipEvent,
  type IAutoMoviePhysicalProfile,
  type IAutoMoviePhysicalRecoveryState,
  type IAutoMoviePhysicalSimulation,
  type IAutoMoviePhysicalSimulationInput,
  type IAutoMoviePhysicsCache,
  type IAutoMovieProjectPhysicalTargets,
  type IAutoMovieRigidTransform,
  type IAutoMovieSamplePhysicalTarget,
  type IAutoMovieSeedPhysicalChainTarget,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEnginePhysicalGeometry } from "./AutoMovieEnginePhysicalGeometry";
import { AutoMovieEnginePhysicalSpanContacts } from "./AutoMovieEnginePhysicalSpanContacts";
import { AutoMovieEnginePhysicalStepPlanner } from "./AutoMovieEnginePhysicalStepPlanner";
import { AutoMovieEnginePhysicsCache } from "./AutoMovieEnginePhysicsCache";
import { AutoMovieEngineXpbdArticulation } from "./AutoMovieEngineXpbdArticulation";
import type { AutoMovieEngineXpbdBody } from "./AutoMovieEngineXpbdBody";
import type { AutoMovieEngineXpbdWorld } from "./AutoMovieEngineXpbdWorld";
import type {
  IAutoMovieEnginePhysicalBinding,
} from "./IAutoMovieEnginePhysicalBinding";
import type { IAutoMovieEnginePhysicalSimulationCheckpointCapture } from "./IAutoMovieEnginePhysicalSimulationCheckpointCapture";
import { admitPhysicalBody } from "./internal/admitPhysicalBody";
import { admitPhysicalOutcomes } from "./internal/admitPhysicalOutcomes";
import { admitPhysicalSimulation } from "./internal/admitPhysicalSimulation";
import { admitPhysicalTargets } from "./internal/admitPhysicalTargets";
import { assertPhysicalReturnPath } from "./internal/assertPhysicalReturnPath";
import { auditPhysicalOutcomes } from "./internal/auditPhysicalOutcomes";
import { bindPhysicalWorld } from "./internal/bindPhysicalWorld";
import { capturePhysicalSimulationCheckpoint } from "./internal/capturePhysicalSimulationCheckpoint";
import { checkpointPhysicalSimulation } from "./internal/checkpointPhysicalSimulation";
import { computePhysicalKinematicFrames } from "./internal/computePhysicalKinematicFrames";
import {
  fitPhysicalWholeBodyTarget,
} from "./internal/fitPhysicalWholeBodyTarget";
import { hasPhysicalHandoff } from "./internal/hasPhysicalHandoff";
import { isPhysicalActuatorChain } from "./internal/isPhysicalActuatorChain";
import { physicalInputDigest } from "./internal/physicalInputDigest";
import { preparePhysicalCoupledTargetSchedule } from "./internal/preparePhysicalCoupledTargetSchedule";
import {
  preparePhysicalTargetSampler,
} from "./internal/preparePhysicalTargetSampler";
import { projectPhysicalTargets } from "./internal/projectPhysicalTargets";
import { readPhysicalFrame } from "./internal/readPhysicalFrame";
import { readPhysicalScene } from "./internal/readPhysicalScene";
import {
  resolvePhysicalPerformanceMode,
} from "./internal/resolvePhysicalPerformanceMode";
import { recordPhysicalCoupledFit } from "./internal/recordPhysicalCoupledFit";
import { restorePhysicalSimulationCheckpoint } from "./internal/restorePhysicalSimulationCheckpoint";
import {
  samplePhysicalAuthoredTargets,
} from "./internal/samplePhysicalAuthoredTargets";
import { samplePhysicalOwnership } from "./internal/samplePhysicalOwnership";
import { samplePhysicalTarget } from "./internal/samplePhysicalTarget";
import { seedPhysicalChainTarget } from "./internal/seedPhysicalChainTarget";
import { settlePhysicalBodies } from "./internal/settlePhysicalBodies";
import { trackPhysicalWorld } from "./internal/trackPhysicalWorld";
import { yieldPhysicalSimulation } from "./internal/yieldPhysicalSimulation";
import { AutoMovieEnginePhysicalTracking } from "./AutoMovieEnginePhysicalTracking";
import { AutoMovieEnginePhysics } from "./AutoMovieEnginePhysics";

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
   * Reject an obstructed C1 return before advancing native bodies. This checks
   * the complete next kinematic articulation against current dynamic receivers,
   * the floor, admitted self pairs and fixed pivots. It is a discrete path
   * admission, not a continuous collision or dynamically feasible control
   * certificate.
   */
  public static assertReturnPath(
    input: IAutoMoviePhysicalSimulationInput.IInput,
    bound: IAutoMovieEnginePhysicalBinding,
    tick: number,
    phase: "before" | "after",
  ): void {
    assertPhysicalReturnPath(input, bound, tick, phase);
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
   *   step; the open contact episodes by pair key and the softened tracking's
   *   end seconds by body/bone key, both read; and the completed step.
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
   * Fit a whole articulated body to one endpoint goal while a support segment
   * stays held, turning only about its contact.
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
   * @returns World poses of every original segment, and the residual report.
   */
  public static fitWholeBodyTarget(
    input: IAutoMovieFitPhysicalWholeBodyTarget.IInput,
  ): IAutoMovieFitPhysicalWholeBodyTarget.IResult {
    return fitPhysicalWholeBodyTarget(input);
  }

  /**
   * Inspect run-owned transitions without allocating a key array on each native
   * tick.
   */
  public static hasHandoff(
    transitions:
      | Readonly<Record<string, IAutoMoviePhysicalHandoff>>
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
  ): (fraction: number) => IAutoMovieSamplePhysicalTarget.IResult {
    return preparePhysicalTargetSampler(before, after, rate);
  }

  /**
   * Convert authored placements into the declared fixed-pivot physical tree.
   * Preserve root placement and requested parent-relative rotations, project
   * every native angular coordinate, then reconstruct coincident anchors in
   * parent order. Report the largest translation and angular adjustment so an
   * author can detect a physical approximation that changes the intended pose.
   * This operates on motor goals only, never on a simulated or displayed
   * frame.
   */
  public static projectTargets(
    profile: IAutoMoviePhysicalProfile,
    authored: Readonly<Record<string, IAutoMovieRigidTransform>>,
  ): IAutoMovieProjectPhysicalTargets.IResult {
    return projectPhysicalTargets(profile, authored);
  }

  /**
   * Copy display state without retaining solver bodies or changing solver
   * order.
   */
  public static readFrame(
    bound: IAutoMovieEnginePhysicalBinding,
    seconds: number,
  ): IAutoMoviePhysicalFrame {
    return readPhysicalFrame(bound, seconds);
  }

  /**
   * Own one simultaneous native scene per controller tick. A later ownership
   * write refreshes only its body's changed transforms, preserving snapshots
   * already retained by fitted plans.
   */
  public static readScene(
    bound: IAutoMovieEnginePhysicalBinding,
    previous?: Readonly<
      Record<string, Readonly<Record<string, IAutoMovieRigidTransform>>>
    >,
    body?: string,
  ): Record<string, Record<string, IAutoMovieRigidTransform>> {
    return readPhysicalScene(bound, previous, body);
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
   * Reuse admitted interval coefficients while retaining the original authored
   * interpolation clock and rate arithmetic. Mutable direct callers are checked
   * by the scalar-aware bone samplers.
   */
  public static sampleAuthoredTargets(
    body: IAutoMoviePhysicalSimulationInput.IBody,
    target: IAutoMoviePhysicalSimulationInput.ITarget,
    bound: IAutoMovieEnginePhysicalBinding,
    step: number,
    seconds: number,
    rate: number,
  ): Record<string, IAutoMovieSamplePhysicalTarget.IResult> {
    return samplePhysicalAuthoredTargets(
      body,
      target,
      bound,
      step,
      seconds,
      rate,
    );
  }

  /**
   * Resolve the last causal native authority change for one segment. Live
   * caches and solver-free archives share this exact arbitrary-time selection;
   * no authored clock reconstructs contact activation or return completion.
   */
  public static sampleOwnership(
    events: readonly IAutoMoviePhysicalOwnershipEvent[],
    duration: number,
    body: string,
    bone: string,
    seconds: number,
  ): IAutoMoviePhysicalOwnershipEvent["kind"] {
    return samplePhysicalOwnership(
      events,
      duration,
      body,
      bone,
      seconds,
    );
  }

  /**
   * Interpolate sampled goals and derive world velocities from the same
   * shortest arc.
   */
  public static sampleTarget(
    before: IAutoMovieRigidTransform,
    after: IAutoMovieRigidTransform,
    fraction: number,
    rate: number,
  ): IAutoMovieSamplePhysicalTarget.IResult {
    return samplePhysicalTarget(before, after, fraction, rate);
  }

  /**
   * Seed a straight-chain singularity with the shared triangle solver, through
   * bounded coordinates only.
   */
  public static seedChainTarget(
    input: IAutoMovieSeedPhysicalChainTarget.IInput,
  ): void {
    seedPhysicalChainTarget(input);
  }

  /**
   * Apply bounded PD forces and equal-opposite joint torques before the fixed
   * step.
   */
  public static trackWorld(
    world: AutoMovieEngineXpbdWorld,
    input: IAutoMoviePhysicalSimulationInput.IInput,
    bound: IAutoMovieEnginePhysicalBinding,
    step: number,
    softened: IAutoMovieEntry<string, number>[],
    diagnostics: IAutoMoviePhysicalSimulationInput.IDiagnostic[],
    recovery: Record<string, IAutoMoviePhysicalRecoveryState>,
    contacts: readonly IAutoMovieContactReceipt[],
    seconds: number,
  ): void {
    trackPhysicalWorld(
      world,
      input,
      bound,
      step,
      softened,
      diagnostics,
      recovery,
      contacts,
      seconds,
    );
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
  ) {}

  /**
   * Measure authored-relative joint errors at local film seconds.
   *
   * Errors are shortest relative-rotation distances in radians. Saturation
   * lists are the last completed step's pre-solve torque-cap forecasts, not
   * measured motor impulses. Invalid time is rejected by cache.at.
   */
  public trackingAt(
    seconds: number,
  ): IAutoMoviePhysicalSimulationInput.IDiagnostic[] {
    return AutoMovieEnginePhysicalTracking.sample(
      this.input,
      this.cache,
      this.tracking,
      seconds,
    );
  }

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
    const owned: IAutoMoviePhysicalSimulationInput.IInput =
      structuredClone(input);
    if (owned.substeps === undefined) owned.substeps = 16;

    if (owned.contactTolerance === undefined) owned.contactTolerance = 0.0001;
    if (owned.contactFrequency === undefined) owned.contactFrequency = 240;
    if (owned.settleSeconds === undefined) owned.settleSeconds = 0.5;
    for (const body of owned.bodies) {
      if (body.maximumBindings === undefined) body.maximumBindings = 16;
      if (body.handoffSeconds === undefined) body.handoffSeconds = 0.2;
      if (body.handoffLimits === undefined)
        body.handoffLimits = {
          maximumLinearError: owned.contactTolerance,
          // Post-stabilization at return entry projects each joint exactly,
          // leaving the float64 rounding of its composed rotations: 64 ulps.
          maximumJointViolation: 64 * Number.EPSILON,
        };
    }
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
    if (previous?.cache.identity === identity) {
      progress?.(
        Math.round(owned.duration * owned.rate),
        Math.round(owned.duration * owned.rate),
      );
      signal?.throwIfAborted();
      return previous;
    }
    const cache: AutoMovieEnginePhysicsCache = new AutoMovieEnginePhysicsCache(identity, owned.rate, owned.duration);
    const count: number = Math.round(owned.duration * owned.rate);

    // Every authored blow is known before the run, so a resumed run lists the
    // same ones; the solver applies each at its step's first substep.
    for (const impulse of owned.impulses)
      if (
        impulse.step <= count &&
        AutoMovieEngineVector3.length(impulse.impulse) > 0
      )
        cache.impulses.push({
          body: impulse.body,
          seconds: (impulse.step - 1) / owned.rate,
        });
    const diagnostics: IAutoMoviePhysicalSimulationInput.IDiagnostic[] = [];

    // A refit later in the same step replaces that step's report.
    const fits: IAutoMoviePhysicalCoupledTargetFit.IConverged[] = [];
    const coupling:
      | IAutoMovieEnginePhysicalBinding.ICoupledTargetRun
      | undefined = schedule && { schedule, fits };

    // A fully kinematic film constructs no dynamics world and takes no solver steps.
    if (
      owned.bodies.every(
        (body: (typeof owned.bodies)[number]): boolean =>
          body.mode.kind === "kinematic",
      )
    ) {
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
        schedule && coupledSeries(fits),
      );
    }
    {
      const start: number = checkpointPhysicalSimulation(owned, previous);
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
      const bound: IAutoMovieEnginePhysicalBinding = bindPhysicalWorld(world, owned, start > 0);
      bound.coupling = coupling;

      // The equal prefix keeps the reports of its completed steps.
      if (schedule && start > 0)
        for (const [step, groups] of Object.entries(
          previous!.coupledTargetFits ?? {},
        ))
          if (Number(step) <= start && groups)
            for (const report of Object.values(groups))
              if (report) recordPhysicalCoupledFit(fits, report);
      if (start === 0) cache.ownership.push(...bound.ownership);
      bound.ownership = cache.ownership;
      bound.supportWrenches = cache.supportWrenches;
      const resumed: IAutoMoviePhysicalControllerCheckpoint | undefined =
        previous?.cache.controllerCheckpoints.find(
          (entry) => entry.key === start,
        )?.value;
      if (start > 0)
        for (const [id, state] of Object.entries(
          resumed!.handoffs ?? {},
        ))
          bound.handoffs[bound.ids.indexOf(id)] = structuredClone(state);
      if (start > 0)
        for (const id of resumed!.released ?? [])
          bound.released[bound.ids.indexOf(id)] = true;
      if (start > 0)
        for (const [id, planned] of Object.entries(
          resumed!.contactTargets ??
            {},
        ))
          bound.contactTargets[bound.ids.indexOf(id)] = structuredClone(planned);
      if (start > 0)
        for (const [id, planned] of Object.entries(
          resumed!.balanceTargets ??
            {},
        ))
          bound.planned[bound.ids.indexOf(id)] = structuredClone(planned);
      if (start > 0)
        for (const [id, planned] of Object.entries(
          resumed!.supportTargets ??
            {},
        ))
          bound.supportPlanned[bound.ids.indexOf(id)] = structuredClone(planned);
      if (
        owned.bodies.some(
          (body: IAutoMoviePhysicalSimulationInput.IBody): boolean =>
            !!body.selfAvoidance ||
            body.targets.some(
              (target: IAutoMoviePhysicalSimulationInput.ITarget): boolean =>
                !!target.bindings?.length ||
                !!target.pointBounds?.length ||
                target.dynamicSegments !== undefined,
            ),
        )
      )
        bound.geometry = await AutoMovieEnginePhysicalGeometry.prepare();
      if (start > 0)
        for (const id of resumed!.contactReleased ?? [])
          if (!bound.contactReleased.includes(id)) bound.contactReleased.push(id);
      if (start > 0)
        settlePhysicalBodies.restore(
          bound,
          resumed!,
        );
      await yieldPhysicalSimulation(
        start,
        count,
        owned.yieldEvery,
        signal,
        progress,
      );
      if (start > 0)
        for (const body of owned.bodies) {
          const target: IAutoMoviePhysicalSimulationInput.ITarget =
            AutoMovieEnginePhysicalTracking.sampleTarget(
              body,
              body.targets[start]!,
              cache.contacts,
              start / owned.rate,
              bound.contactReleased,
            );

          // The snapshot already owns the cleared forces and passive motors.
          if (
            body.mode.kind !== "kinematic" &&
            bound.dynamic[bound.ids.indexOf(body.id)]!.length > 0 &&
            target.strength === 0 &&
            !Object.values(target.jointStrength ?? {}).some(
              (strength: number): boolean => strength > 0,
            )
          )
            bound.released[bound.ids.indexOf(body.id)] = true;
        }
      world.timestep = 1 / (owned.rate * owned.substeps!);

      world.allowedError = owned.contactTolerance!;
      world.contactFrequency = owned.contactFrequency!;
      if (start === 0) {
        cache.frames.push(readPhysicalFrame(bound, 0));
        cache.checkpoints.push({ key: 0, value: world.takeSnapshot() });
      }
      const active: IAutoMovieEntry<string, IAutoMovieContactReceipt>[] = [];
      const softened: IAutoMovieEntry<string, number>[] = [];
      const filter: AutoMovieEngineXpbdWorld.Filter =
        AutoMovieEnginePhysics.preparePhysicalContactHooks(owned, bound);
      if (start > 0) {
        const state: IAutoMoviePhysicalControllerCheckpoint =
          cache.controllerCheckpoints.find(
            (entry) => entry.key === start,
          )!.value;
        for (const [key, id] of state.active)
          active.push({
            key,
            value: cache.contacts.find(
              (receipt: (typeof cache.contacts)[number]): boolean =>
                receipt.id === id,
            )!,
          });
        for (const [key, until] of state.softened)
          softened.push({ key, value: until });
      }
      const settling: settlePhysicalBodies.IContext = {
        world,
        input: owned,
        bound,
        contacts: cache.contacts,
        recovery: cache.recovery,
      };
      const simulated: number = owned.bodies.filter(
        (body: IAutoMoviePhysicalSimulationInput.IBody): boolean =>
          body.mode.kind !== "kinematic",
      ).length;
      let solved: number = 0;
      for (let step: number = start + 1; step <= count; step++) {
        signal?.throwIfAborted();
        const seconds: number = step / owned.rate;
        const found: string[] = [];
        let stepped: boolean = false;
        for (let substep: number = 1; substep <= owned.substeps!; substep++) {
          const tick: number = (step - 1) * owned.substeps! + substep;
          const instant: number = tick / (owned.rate * owned.substeps!);
          settlePhysicalBodies.wake(settling, step, substep, instant);

          // With every simulated body settled after the wake check, and no
          // kinematic body to follow its targets, nothing can move this
          // substep: the tracker and the solver rest and the held poses stand.
          // A kinematic body still moves, and the tracker drives it, but the
          // step then integrates no dynamic body unless the body wakes one
          // (`settlePhysicalBodies.reach`), and only such a substep is solved.
          if (bound.settled.every((held) => held !== undefined)) continue;
          trackPhysicalWorld(
            world,
            owned,
            bound,
            step,
            softened,
            diagnostics,
            cache.recovery,
            cache.contacts,
            instant,
          );
          assertPhysicalReturnPath(owned, bound, tick, "before");
          for (const impulse of owned.impulses)
            if (impulse.step === step && substep === 1) {
              const body: IAutoMoviePhysicalSimulationInput.IBody =
                owned.bodies.find(
                  (candidate: (typeof owned.bodies)[number]): boolean =>
                    candidate.id === impulse.body,
                )!;
              // The blow acts through the struck body's whole articulation
              // (`AutoMovieEngineXpbdArticulation.impulse`).
              AutoMovieEngineXpbdArticulation.impulse(
                world.joints,
                bound.segments[bound.ids.indexOf(impulse.body)]!.find(
                  (entry) => entry.key === impulse.bone,
                )!.value,
                impulse.point,
                AutoMovieEngineVector3.scale(
                  impulse.impulse,
                  body.mode.kind === "exaggerated" ? body.mode.impulse : 1,
                ),
              );
              if (AutoMovieEngineVector3.length(impulse.impulse) > 0)
                soften(
                  softened,
                  `${impulse.body}/${impulse.bone}`,
                  instant + body.complianceSeconds,
                );
            }
          // Settled bodies the predicted poses reach wake before detection.
          world.step(filter, (): void => settlePhysicalBodies.reach(settling));
          if (
            bound.settled.filter((held) => held !== undefined).length <
            simulated
          )
            stepped = true;
          assertPhysicalReturnPath(owned, bound, tick, "after");
          for (const [at, body] of owned.bodies.entries())
            for (const segment of body.profile.segments) {
              const rigid: AutoMovieEngineXpbdBody = bound.segments[
                at
              ]!.find((entry) => entry.key === segment.bone)!.value;

              const pose: IAutoMovieRigidTransform = {
                position: rigid.translation(),
                rotation: rigid.rotation(),
              };
              if (
                segment.shapes.some(
                  (shape: (typeof segment.shapes)[number]): boolean =>
                    !AutoMovieEnginePhysics.inPhysicalFloorBounds(pose, shape, owned.floorBounds),
                )
              )
                throw new Error(
                  `Physical floor domain exceeded: ${body.id}/${segment.bone} at ${instant}`,
                );
            }
          for (const measured of AutoMovieEnginePhysics.solvePhysicalCompliantContacts(
            world,
            bound.surfaces,
            instant,
            world.timestep,
          )) {
            AutoMovieEnginePhysics.recordPhysicalContact({
              ...measured,
              seconds,
              a: bound.colliders[measured.handle]!,
              b: bound.colliders[measured.other]!,
              dt: 1 / owned.rate,
              contacts: cache.contacts,
              active,
              found,
            });
          }
          AutoMovieEnginePhysics.collectPhysicalContacts(
            world,
            owned,
            bound,
            seconds,
            cache.contacts,
            active,
            found,
          );
          AutoMovieEnginePhysicalSpanContacts.record({
            settings: owned,
            bound,
            recovery: cache.recovery,
            instant,
            seconds,
            step,
            contacts: cache.contacts,
            active,
            found,
          });
          for (const key of found) {
            const receipt: IAutoMovieContactReceipt = active.find(
              (entry) => entry.key === key,
            )!.value;
            if (receipt.a.body === "floor" || receipt.b.body === "floor")
              continue;
            for (const side of [receipt.a, receipt.b]) {
              const body: IAutoMoviePhysicalSimulationInput.IBody =
                owned.bodies.find(
                  (candidate: (typeof owned.bodies)[number]): boolean =>
                    candidate.id === side.body,
                )!;
              soften(
                softened,
                `${side.body}/${side.bone}`,
                instant + body.complianceSeconds,
              );
            }
          }
        }
        if (stepped) solved++;
        settlePhysicalBodies.hold(bound, active, found, seconds);
        for (let at: number = active.length - 1; at >= 0; at--)
          if (!found.includes(active[at]!.key)) active.splice(at, 1);
        settlePhysicalBodies.settle(settling, step, seconds);
        cache.frames.push(
          settlePhysicalBodies.frame(bound, readPhysicalFrame(bound, seconds)),
        );
        if (plan.snapshots.includes(step))
          AutoMovieEnginePhysicalSimulation.captureCheckpoint({
            cache,
            world,
            bound,
            active,
            softened,
            step,
          });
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
        schedule && coupledSeries(fits),
      );
    }
  }
}

/*
 * The converged reports by output step, then group.
 */
function coupledSeries(
  fits: readonly IAutoMoviePhysicalCoupledTargetFit.IConverged[],
): IAutoMoviePhysicalCoupledTargetFit.ISeries {
  const series: Record<
    number,
    Record<string, IAutoMoviePhysicalCoupledTargetFit.IConverged>
  > = Object.create(null);
  for (const fit of fits) {
    const groups: Record<
      string,
      IAutoMoviePhysicalCoupledTargetFit.IConverged
    > = series[fit.step] ?? Object.create(null);
    groups[fit.group] = fit;
    series[fit.step] = groups;
  }
  return series;
}

/*
 * Set the second the tracking of one body's bone stays softened until.
 */
function soften(
  softened: IAutoMovieEntry<string, number>[],
  key: string,
  value: number,
): void {
  const at: number = softened.findIndex((entry) => entry.key === key);
  softened.splice(at < 0 ? softened.length : at, 1, { key, value });
}

interface IAdmittedResult {
  owned: IAutoMoviePhysicalSimulationInput.IInput;
  schedule: IAutoMovieEnginePhysicalBinding.ICoupledTargetSchedule | undefined;
}
