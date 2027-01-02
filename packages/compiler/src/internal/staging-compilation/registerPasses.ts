import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRecords,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedRig,
  IAutoMovieResolvedStaging,
  IAutoMovieRig,
  IAutoMovieStagingReport,
  IAutoMovieStagingResult,
  IAutoMovieWorkObserver,
} from "@automovie/interface";
import {
  AutoMovieKinematicsApproachLaying,
  AutoMovieKinematicsBaseChecking,
  AutoMovieKinematicsBaseLaying,
  AutoMovieKinematicsClearanceMeasuring,
  AutoMovieKinematicsContactPlacing,
  AutoMovieKinematicsContactReading,
  AutoMovieKinematicsEasedStep,
  AutoMovieKinematicsFrameReading,
  AutoMovieKinematicsHolderReading,
  AutoMovieKinematicsMassMovement,
  AutoMovieKinematicsMassSupport,
  AutoMovieKinematicsMomentTimes,
  AutoMovieKinematicsMotionFolding,
  AutoMovieKinematicsMotionWriting,
  AutoMovieKinematicsPathLaying,
  AutoMovieKinematicsPathPlaying,
  AutoMovieKinematicsPathTiming,
  AutoMovieKinematicsPhaseCut,
  AutoMovieKinematicsPoseJoining,
  AutoMovieKinematicsPoseSolve,
  AutoMovieKinematicsReach,
  AutoMovieKinematicsRigAdmission,
  AutoMovieKinematicsSolveOrder,
  AutoMovieKinematicsStagingReading,
  AutoMovieKinematicsStagingReporting,
  AutoMovieKinematicsStatementReads,
  AutoMovieKinematicsStretchOrder,
  AutoMovieKinematicsTreeSweep,
  type AutoMovieKinematicsStepPlaying,
} from "@automovie/kinematics";
import {
  AutoMoviePhysicsClearancePreparing,
  AutoMoviePhysicsFlight,
  AutoMoviePhysicsLooseFollowing,
  AutoMoviePhysicsLooseSimulation,
  AutoMoviePhysicsWaySearch,
} from "@automovie/physics";

import type { IAutoMovieCompilerJobRequest } from "../../session";
import { boundTrial } from "../job/boundTrial";
import { equalValues } from "../records/equalValues";
import { borrowSurfaces } from "./borrowSurfaces";
import { measureFlightForces } from "./measureFlightForces";
import { registerFitting } from "./registerFitting";
import { registerSurfaces } from "./registerSurfaces";

/**
 * Give each costly service a record in the session, once for all stagings.
 *
 * Ephemeral intra-compilation helpers (`findReads`, `timeWay`, `playWay`,
 * `placeContacts`, `checkBase`, `measureClearances`) run unrecorded so cold
 * compiles and per-round narrowed incremental diffs never thrash binary
 * encoding, SHA-256, input cloning or `store.beside`. A session observes each
 * run of them as a service. Incremental pose, base, timing, motion, report and
 * approach passes stay recorded so unchanged moments reuse across edits, rounds
 * and legs. Physics-only and clearance-only records register lazily on first
 * demand so pure animation stagings never install unused physics machinery.
 * Canonical declaration rigs and per-rig solid BVHs are shared across all
 * bodies, stagings and shared stores.
 *
 * What the passes tell goes nowhere until a compilation says where it wants it.
 */
export function registerPasses(
  records: IAutoMovieCompilerRecords,
  currentTrial?: () => IAutoMovieCompilerJobRequest.ITrial | undefined,
): (
  context: IAutoMovieCompilerQueryContext,
  pairs?: readonly AutoMovieKinematicsPhaseCut.IAttachmentPair[],
) => AutoMovieKinematicsStepPlaying.IPasses {
  const surfaces: ReturnType<typeof registerSurfaces> = registerSurfaces(
    records,
    currentTrial && (() => boundTrial(currentTrial(), "a staging surface comparison")?.debit),
  );
  // The record belongs to the session. Select the observer only when its
  // service actually runs, including a revalidation under a later request.
  function measured<Input, Output>(
    service: (props: Input, work?: IAutoMovieWorkObserver) => Output,
  ): (props: Input) => Output {
    return currentTrial
      ? (props) => service(props, boundTrial(currentTrial(), "an engine calculation"))
      : service;
  }
  const keep = <Props, Value, Fallback>(
    name: string,
    service: (props: Props) => IAutoMovieStagingResult<Value, Fallback>,
    stand: (context: IAutoMovieCompilerQueryContext, props: Props) => Props = (
      _context,
      props,
    ) => props,
  ): Kept<Props, Value, Fallback> => {
    const run: (
      context: IAutoMovieCompilerQueryContext,
      input: { readonly unit: string; readonly props: Props },
    ) => IAutoMovieStagingResult<Value, Fallback> = records.record<
      { readonly unit: string; readonly props: Props },
      Value,
      AutoMovieStagingFindingKind,
      Fallback
    >({
      name: `stagingCompilation.${name}`,
      settled: true,
      identity: (input) => input.unit,
      compute: (context, input) => service(stand(context, input.props)),
    });
    return (context) => (unit, props) => run(context, { unit, props });
  };
  /** What a service is asked, with the solids of the bodies of its staging at hand when needed. */
  const staged = <Props extends { readonly staging: IAutoMovieResolvedStaging }>(
    context: IAutoMovieCompilerQueryContext,
    props: Props,
  ): Props =>
    stagingNeedsSurfaces(props.staging)
      ? { ...props, staging: surfaces(context)(props.staging) }
      : props;

  // Tier 1: Canonical declaration rig admission shared across all bodies, stagings and sessions.
  const admitCanonical = records.record<
    IAutoMovieRig,
    IAutoMovieResolvedRig,
    AutoMovieStagingFindingKind,
    IAutoMovieResolvedRig | null
  >({
    name: "stagingCompilation.canonicalRig",
    frozen: true,
    settled: true,
    compute: (_context, rig) => AutoMovieKinematicsRigAdmission.admit({ rig }),
  });
  // Tier 2: Lightweight staging `keep` mask over a canonical rig with follower couplings.
  const admitKeep = records.record<
    {
      readonly rig: IAutoMovieRig;
      readonly prepared?: IAutoMovieResolvedRig;
      readonly keep: readonly string[];
    },
    IAutoMovieResolvedRig,
    AutoMovieStagingFindingKind,
    IAutoMovieResolvedRig | null
  >({
    name: "stagingCompilation.rig",
    settled: true,
    key: ({ rig, prepared, keep }) => prepared ? [prepared, keep] : { rig, keep },
    compute: (_context, { rig, prepared, keep }) =>
      prepared
        ? AutoMovieKinematicsRigAdmission.project(prepared, keep)
        : AutoMovieKinematicsRigAdmission.admit({ rig, keep }),
  });

  // Per-rig clearance solid BVH preparation shared across all stagings and sessions.
  // A digest is a lookup hint. Keep declared and resolved limits with the
  // ordered solids so a different admissible motion cannot alias this rig.
  const rigKey = ({ digest, rig, links, coordinates, couplings }: IAutoMovieResolvedRig) => ({
    digest,
    declared: rig.links,
    relations: rig.relations,
    joints: rig.joints,
    channels: rig.channels,
    ties: rig.couplings,
    links,
    coordinates,
    couplings,
  });
  type RigKey = ReturnType<typeof rigKey>;
  let clearanceRecords: {
    readonly prepareRigClearance: (
      context: IAutoMovieCompilerQueryContext,
      input: { readonly rig: IAutoMovieResolvedRig; readonly key: RigKey },
    ) => ClearancePart;
    readonly prepareAssembledClearance: (
      context: IAutoMovieCompilerQueryContext,
      input: { readonly rigs: readonly IAutoMovieResolvedRig[]; readonly keys: readonly RigKey[] },
    ) => ClearancePart;
  } | undefined;
  const openClearance = () => {
    if (clearanceRecords !== undefined) return clearanceRecords;
    const prepareRigClearance = records.record<
      { readonly rig: IAutoMovieResolvedRig; readonly key: RigKey },
      AutoMovieKinematicsClearanceMeasuring.IPrepared,
      AutoMovieStagingFindingKind,
      AutoMovieKinematicsClearanceMeasuring.IPrepared
    >({
      name: "stagingCompilation.rigClearance",
      settled: true,
      key: ({ key }) => key,
      compute: (_context, { rig }) =>
        AutoMovieKinematicsClearanceMeasuring.prepare({ rigs: [rig] }),
    });
    // Compiler-owned clearance `bodies` snapshot registered directly in `store.kept` so
    // repeated `solvePose` inputs reuse its cached nested digest and owners in O(1)
    // instead of re-encoding and re-cloning every BVH tree and solid core per pose.
    const prepareClearanceBodies = records.record<
      {
        readonly keys: readonly RigKey[];
        readonly parts: readonly ClearancePart[];
      },
      AutoMoviePhysicsClearancePreparing.IPrepared,
      AutoMovieStagingFindingKind,
      AutoMoviePhysicsClearancePreparing.IPrepared
    >({
      name: "stagingCompilation.clearanceBodies",
      settled: true,
      key: ({ keys }) => keys,
      compute: (_context, { parts }) => ({
        success: true,
        value: AutoMoviePhysicsClearancePreparing.join({
          parts: parts.map(({ value }) => value.bodies),
        }),
      }),
    });
    // Assembled multi-rig clearance (`{ bodies, first, rules }` + shifted findings) cached
    // per immutable ordered rig selection so repeated `prepareClearance` calls across legs,
    // steps and pose rounds perform zero re-allocation, parent rebasing, or finding shifting.
    const prepareAssembledClearance = records.record<
      { readonly rigs: readonly IAutoMovieResolvedRig[]; readonly keys: readonly RigKey[] },
      AutoMovieKinematicsClearanceMeasuring.IPrepared,
      AutoMovieStagingFindingKind,
      AutoMovieKinematicsClearanceMeasuring.IPrepared
    >({
      name: "stagingCompilation.clearanceAssembly",
      settled: true,
      key: ({ keys }) => keys,
      compute: (context, { rigs, keys }) => {
        // Only the single-rig preparation is shared. Joining still needs every
        // occurrence in order, including its offset and its shifted findings.
        const prepared = new Map<string, { key: RigKey; part: ClearancePart }>();
        const parts = rigs.map((rig, index) => {
          const key = keys[index]!;
          if (!key.digest) return prepareRigClearance(context, { rig, key });
          const known = prepared.get(key.digest);
          if (known && equalValues(known.key, key, false,
            boundTrial(currentTrial?.(), "a clearance rig comparison")?.debit)) return known.part;
          const part = prepareRigClearance(context, { rig, key });
          if (!known) prepared.set(key.digest, { key, part });
          return part;
        });
        const bodies = prepareClearanceBodies(context, { keys, parts });
        return AutoMovieKinematicsClearanceMeasuring.join({
          parts,
          bodies: bodies.value,
        });
      },
    });
    clearanceRecords = { prepareRigClearance, prepareAssembledClearance };
    return clearanceRecords;
  };

  const readStaging = records.record<
    { readonly unit: string; readonly props: AutoMovieKinematicsStagingReading.IProps },
    IAutoMovieResolvedStaging,
    AutoMovieStagingFindingKind,
    IAutoMovieResolvedStaging | null
  >({
    name: "stagingCompilation.reading",
    frozen: true,
    settled: true,
    identity: (input) => input.unit,
    compute: (_context, input) => {
      const debit = boundTrial(currentTrial?.(), "a staging reading")?.debit;
      return AutoMovieKinematicsStagingReading.read(input.props, debit && (() => debit("occurrences")), debit);
    },
  });
  const layWay = keep("way", measured(AutoMovieKinematicsPathLaying.lay));
  const solveTimes = records.record<
    { readonly unit: string; readonly props: AutoMovieKinematicsMomentTimes.IProps },
    ReturnType<typeof AutoMovieKinematicsMomentTimes.solve>["value"],
    AutoMovieStagingFindingKind,
    ReturnType<typeof AutoMovieKinematicsMomentTimes.solve>["value"]
  >({
    name: "stagingCompilation.times",
    frozen: true,
    settled: true,
    identity: (input) => input.unit,
    compute: (_context, input) => AutoMovieKinematicsMomentTimes.solve(input.props),
  });
  const baseCurves = new WeakMap<
    readonly IAutoMovieResolvedPieces[],
    AutoMovieKinematicsBaseLaying.IEdition["curves"]
  >();
  let latestBaseCurves: AutoMovieKinematicsBaseLaying.IEdition["curves"] | undefined;
  const layBase = records.record<
    { readonly unit: string; readonly props: AutoMovieKinematicsBaseLaying.IProps },
    readonly IAutoMovieResolvedPieces[],
    AutoMovieStagingFindingKind,
    readonly IAutoMovieResolvedPieces[]
  >({
    name: "stagingCompilation.base",
    frozen: true,
    settled: true,
    identity: ({ unit }) => unit,
    compute: (context, { props }, before) => {
      const priorCurves = before ? baseCurves.get(before) : undefined;
      const edition = AutoMovieKinematicsBaseLaying.revise(
        staged(context, props),
        priorCurves !== undefined && before ? { pieces: before, curves: priorCurves } : undefined,
      );
      latestBaseCurves = edition.value.curves;
      return { ...edition, value: edition.value.pieces };
    },
  });
  // A recorded pose receives a detached input. Rate questions can therefore
  // share a reading inside one play, but neither a caller's mutable buffers
  // nor a context from an earlier execution may enter that reading.
  type Question = Omit<AutoMovieKinematicsPoseSolve.IProps, "boundReach">;
  type Answer = ReturnType<typeof AutoMovieKinematicsPoseSolve.solve>;
  // Kinematics numbers the bodies, statements and moments of a solve together.
  // Keep that exact scope once, so each pose owns only its varying inputs and
  // a reference to the detached scope. The store charges and releases both.
  const poseScope = records.record<
    IAutoMovieResolvedStaging, IAutoMovieResolvedStaging, AutoMovieStagingFindingKind, never
  >({
    name: "stagingCompilation.poseScope",
    settled: true,
    identity: (scope) => scope.staging.id,
    compute: (_context, scope) => ({ success: true, value: scope }),
  });
  const solveOnce = measured(AutoMovieKinematicsPoseSolve.solve);
  const cold = (
    current: IAutoMovieCompilerQueryContext,
    input: Question,
  ): Answer =>
    solveOnce(staged(current, input));
  let solving = cold;
  const solvePose = records.record<
    { readonly unit: string; readonly props: Question },
    AutoMovieKinematicsPoseSolve.ISolved, AutoMovieStagingFindingKind, AutoMovieKinematicsPoseSolve.ISolved
  >({
    name: "stagingCompilation.pose",
    settled: true,
    identity: ({ unit }) => unit,
    compute: (current, input) => solving(current, input.props),
  });

  function poseFor(
    context: IAutoMovieCompilerQueryContext,
    debit: IAutoMovieWorkObserver["debit"] | undefined,
  ): AutoMovieKinematicsStepPlaying.IPasses["solvePose"] {
    interface IScopeEntry {
      readonly original: IAutoMovieResolvedStaging;
      readonly owned: IAutoMovieResolvedStaging;
      prepared: IAutoMovieResolvedStaging | undefined;
    }
    const buckets = new Map<string, IScopeEntry[]>();
    const byOriginal = new WeakMap<IAutoMovieResolvedStaging, IScopeEntry>();
    const loans = borrowSurfaces();
    let active = false;
    let solve: typeof AutoMovieKinematicsPoseSolve.solve | undefined;
    const prepare = surfaces(loans.read);
    const scopeBucket = (stage: IAutoMovieResolvedStaging): string =>
      `${stage.bodies.length}:${stage.statements.length}:${stage.bodies[0]?.id ?? ""}:${stage.statements[0]?.statement.id ?? ""}`;
    const matchEntry = (
      original: IAutoMovieResolvedStaging,
      candidate: IAutoMovieResolvedStaging,
    ): IScopeEntry | undefined => {
      const direct = byOriginal.get(original);
      if (direct !== undefined && equalValues(direct.owned, candidate, false, debit))
        return direct;
      const list = buckets.get(scopeBucket(candidate));
      if (list === undefined) return undefined;
      for (let i: number = list.length - 1; i >= 0; --i) {
        const entry = list[i]!;
        if (entry === direct) continue;
        if (equalValues(entry.owned, candidate, false, debit)) return entry;
      }
      return undefined;
    };
    const rememberEntry = (entry: IScopeEntry): void => {
      byOriginal.set(entry.original, entry);
      const key = scopeBucket(entry.owned);
      const list = buckets.get(key);
      if (list === undefined) {
        buckets.set(key, [entry]);
        return;
      }
      const existing = list.findIndex((one) => one.owned === entry.owned);
      if (existing >= 0) list[existing] = entry;
      else {
        if (list.length >= 8) list.shift();
        list.push(entry);
      }
    };
    return (unit, props) => {
      const { boundReach, ...input } = props;
      if (
        boundReach !== undefined &&
        boundReach !== AutoMovieKinematicsReach.bound
      )
        return context.service("stagingCompilation.pose", solveOnce, staged(context, props));
      const outer = solving;
      try {
        solving = active ? cold : (current, owned) => {
          // Any nested execution starts independently, even if it has to
          // revalidate a record without going through the passes again.
          solving = cold;
          active = true;
          const direct = byOriginal.get(props.staging);
          if (direct !== undefined) byOriginal.delete(props.staging);
          try {
            const withSurfaces: boolean = stagingHasSolids(owned.staging);
            const prepared = !withSurfaces
              ? owned.staging
              : direct?.prepared !== undefined &&
                  direct.original === props.staging &&
                  equalValues(direct.owned, owned.staging, false, debit)
                ? direct.prepared
                : current.service("stagingCompilation.poseSurfaces", prepare, owned.staging);
            const runSolve = () =>
              (solve ??= measured(AutoMovieKinematicsPoseSolve.bind({ kept: true })))({
                ...owned,
                staging: prepared,
              });
            const answer = withSurfaces ? loans.during(current, runSolve) : runSolve();
            if (answer.success) {
              rememberEntry({
                original: props.staging,
                owned: owned.staging,
                prepared: withSurfaces ? prepared : undefined,
              });
            }
            return answer;
          } finally {
            active = false;
          }
        };
        // Compare the detached snapshot, even for the same source object. A
        // caller can change a typed array between two questions in one play.
        const matched = matchEntry(props.staging, input.staging);
        if (matched !== undefined) {
          input.staging = matched.owned;
        } else {
          const owned = poseScope(context, input.staging).value;
          input.staging = owned;
          rememberEntry({
            original: props.staging,
            owned,
            prepared: undefined,
          });
        }
        return solvePose(context, { unit, props: input });
      } finally {
        solving = outer;
      }
    };
  }
  const layApproach = keep("approach", measured(AutoMovieKinematicsApproachLaying.lay));
  let moveMassRecord: ReturnType<typeof keep<AutoMovieKinematicsMassMovement.IProps, ReturnType<typeof AutoMovieKinematicsMassMovement.move>["value"], ReturnType<typeof AutoMovieKinematicsMassMovement.move>["value"]>> | undefined;
  const measureClearances = measured(AutoMovieKinematicsClearanceMeasuring.measure);
  const fly = measured(AutoMoviePhysicsFlight.fly);
  let plainFlightRecord: ReturnType<typeof keep<AutoMoviePhysicsFlight.IProps, ReturnType<typeof AutoMoviePhysicsFlight.fly>["value"], ReturnType<typeof AutoMoviePhysicsFlight.fly>["value"]>> | undefined;
  let fitting: ReturnType<typeof registerFitting> | undefined;
  const simulate = measured(AutoMoviePhysicsLooseSimulation.simulate);
  let simulateLooseRecord: ReturnType<typeof keep<AutoMoviePhysicsLooseSimulation.IProps, ReturnType<typeof AutoMoviePhysicsLooseSimulation.simulate>["value"], ReturnType<typeof AutoMoviePhysicsLooseSimulation.simulate>["value"]>> | undefined;
  let followLooseRecord: ReturnType<typeof keep<AutoMoviePhysicsLooseFollowing.IProps, ReturnType<typeof AutoMoviePhysicsLooseFollowing.follow>["value"], ReturnType<typeof AutoMoviePhysicsLooseFollowing.follow>["value"]>> | undefined;
  const findWay = measured(AutoMoviePhysicsWaySearch.find);
  const writeMotion = records.record<
    { readonly unit: string; readonly props: AutoMovieKinematicsMotionWriting.IProps },
    ReturnType<typeof AutoMovieKinematicsMotionWriting.write>["value"],
    AutoMovieStagingFindingKind,
    ReturnType<typeof AutoMovieKinematicsMotionWriting.write>["value"]
  >({
    name: "stagingCompilation.motion",
    frozen: true,
    settled: true,
    identity: (input) => input.unit,
    compute: (_context, input) => AutoMovieKinematicsMotionWriting.write(input.props),
  });
  // Keep the raw excursions with their report so the store accounts for
  // them and an equal answer or a shared hit also supplies its own facts.
  interface IMeasuredReport {
    readonly report: IAutoMovieStagingReport;
    readonly facts?: AutoMovieKinematicsStagingReporting.ICorrectionFacts;
  }
  // The registry stores plain maps in key order. Preserve the report as
  // built by ordering only its private lookup tables, never its findings.
  function ordered<Value>(facts: ReadonlyMap<string, Value>): ReadonlyMap<string, Value> {
    let previous: string | undefined;
    for (const key of facts.keys()) {
      if (previous !== undefined && previous > key)
        return new Map([...facts.keys()].sort().map((name) => [name, facts.get(name)!]));
      previous = key;
    }
    return facts;
  }
  const reportStaging = records.record<
    { readonly unit: string; readonly props: Omit<AutoMovieKinematicsStagingReporting.IProps, "onCorrections"> },
    IMeasuredReport,
    AutoMovieStagingFindingKind,
    null
  >({
    name: "stagingCompilation.report",
    settled: true,
    frozen: true,
    identity: ({ unit }) => unit,
    // `reads` is a pure deterministic function of `props.staging` forwarded solely
    // to skip recomputing `findReads`; omit it from the content key and input clone.
    key: ({ unit, props }) => {
      if (props.reads === undefined) return { unit, props };
      const { reads: _reads, ...rest } = props;
      return { unit, props: rest };
    },
    compute: (context, { props }, before) => {
      let captured: AutoMovieKinematicsStagingReporting.ICorrectionFacts | undefined;
      const prior = before?.facts;
      const withSurfaces: boolean = stagingNeedsSurfaces(props.staging);
      const answer = AutoMovieKinematicsStagingReporting.report({
        ...(withSurfaces ? staged(context, props) : props),
        motion: withSurfaces ? surfaces(context)(props.motion) : props.motion,
        ...(props.previousCorrections === undefined && prior !== undefined
          ? { previousCorrections: prior }
          : {}),
        onCorrections: (facts) => {
          captured = { cells: ordered(facts.cells), roots: ordered(facts.roots) };
        },
      }, boundTrial(currentTrial?.(), "a staging report"));
      if (!answer.success) return { ...answer, value: null };
      return {
        ...answer,
        value: { report: answer.value, ...(captured !== undefined && { facts: captured }) },
      };
    },
  });

  const check = measured(AutoMovieKinematicsBaseChecking.check);
  // Only looks in this particular execution can share a surface loan.
  // A later record must acquire its own lines and gaps on first use.
  const checkFor = (
    context: IAutoMovieCompilerQueryContext,
    wrap: (staging: IAutoMovieResolvedStaging) => IAutoMovieResolvedStaging,
  ): AutoMovieKinematicsStepPlaying.IPasses["checkBase"] => {
    let previous: {
      source: IAutoMovieResolvedStaging;
      staging: IAutoMovieResolvedStaging;
      requirements: AutoMovieKinematicsBaseChecking.IAnswers["requirements"];
    } | undefined;
    let balanced: AutoMovieKinematicsBaseChecking.IAnswers["requirements"] | undefined;
    return (_unit, props) => {
      const known = previous?.source === props.staging ? previous : undefined;
      const staging = known?.staging ?? wrap(props.staging);
      // Retiming can replace the violations without replacing the requirement rows.
      const own = (look: AutoMovieKinematicsBaseChecking.ILast, rows: typeof balanced): boolean =>
        rows !== undefined && look.staging === props.staging && look.checked.answers.requirements === rows;
      let last = props.last;
      if (last && known && own(last, known.requirements))
        last = {
          ...last,
          staging,
          // A look that put the balance off names the one that read it last.
          ...(last.supported && own(last.supported, balanced) && { supported: { ...last.supported, staging } }),
        };
      const result = context.service("stagingCompilation.check", check, {
        ...props,
        staging,
        last,
        ...(last && props.last && props.beside?.includes(props.last)
          ? { beside: props.beside.map((one) => one === props.last ? last : one) } : {}),
      });
      if (result.success) {
        const { requirements } = result.value.answers;
        // Rows of another staging belong to another wrapped one.
        if (props.skipSupports !== true) balanced = requirements;
        else if (known === undefined) balanced = undefined;
        previous = { source: props.staging, staging, requirements };
      }
      return result;
    };
  };

  return (context, pairs) => {
    const cut = pairs?.length
      ? AutoMovieKinematicsPhaseCut.bindAttachments(pairs)
      : AutoMovieKinematicsPhaseCut.cut;
    const prepareContextSurfaces = surfaces(context);
    let wrapped: Map<object, object> | undefined;
    const wrapStage = <
      Stage extends { readonly bodies: readonly { readonly rig: IAutoMovieResolvedRig }[] },
    >(
      stage: Stage,
    ): Stage => {
      wrapped ??= new Map();
      let known: object | undefined = wrapped.get(stage);
      if (known === undefined) {
        known = prepareContextSurfaces(stage);
        wrapped.set(stage, known);
      }
      return known as Stage;
    };
    const wrapStaging = (staging: IAutoMovieResolvedStaging): IAutoMovieResolvedStaging =>
      stagingNeedsSurfaces(staging) ? wrapStage(staging) : staging;
    const trial = currentTrial?.();
    // A bounded trial ends the play at the charge it cannot pay, before a
    // further attempt or draft begins. Observation leaves the play as it is.
    const work = boundTrial(trial, "a staging play");
    const debit = work?.debit;
    const checkBase: AutoMovieKinematicsStepPlaying.IPasses["checkBase"] = checkFor(
      context,
      (staging) => (stagingHasSolids(staging) ? wrapStage(staging) : staging),
    );
    let admittedRigs: Map<
      IAutoMovieRig,
      IAutoMovieStagingResult<IAutoMovieResolvedRig, IAutoMovieResolvedRig | null>
    > | undefined;
    return {
      ...(work && { debit: work.debit, reserve: work.reserve }),
      ...(trial && { onFallback: () => trial.dispatch("fallbacks") }),
      ...(!pairs?.length && {
        // Only stock checks and independent clocks allow the player to use
        // prescribed curves directly on stretches with no other demands.
        canPlayBase: (stage, check) =>
          check === checkBase && !stage.leftOut?.length &&
          stage.choices.length === 0 && stage.cycles.length === 0 &&
          stage.durations.every(({ prefers }) => prefers === null || typeof prefers === "number"),
      }),
      admitRig: (_unit, props) => {
        const frozenRig: boolean = !trial && Object.isFrozen(props.rig);
        let canonical = frozenRig ? admittedRigs?.get(props.rig) : undefined;
        if (canonical === undefined) {
          const stripped: IAutoMovieRig = stripLocation(props.rig);
          canonical = admitCanonical(context, stripped);
          if (frozenRig) (admittedRigs ??= new Map()).set(props.rig, canonical);
        }
        if (
          canonical.value === null ||
          props.keep === undefined ||
          canonical.value.couplings.length === 0
        )
          return canonical;
        const stripped: IAutoMovieRig = stripLocation(props.rig);
        const normalized: readonly string[] = [...new Set(props.keep)].sort(
          (a, b) => (a < b ? -1 : a > b ? 1 : 0),
        );
        const isClean: boolean =
          canonical.success && (canonical.warnings?.length ?? 0) === 0;
        return admitKeep(context, {
          rig: stripped,
          ...(isClean && { prepared: canonical.value }),
          keep: normalized,
        });
      },
      readStaging: (unit, props) => readStaging(context, { unit, props }),
      findReads: (_unit, props) =>
        context.service("stagingCompilation.reads", AutoMovieKinematicsStatementReads.find, props),
      layWay: layWay(context),
      timeWay: (_unit, props) =>
        context.service("stagingCompilation.wayTiming", AutoMovieKinematicsPathTiming.time, props),
      playWay: (_unit, props) =>
        context.service("stagingCompilation.wayPlayed", AutoMovieKinematicsPathPlaying.play, props),
      solveTimes: (unit, props) => solveTimes(context, { unit, props }),
      layBase: (unit, props) => {
        const saved = latestBaseCurves;
        latestBaseCurves = undefined;
        try {
          const answer = layBase(context, { unit, props });
          if (latestBaseCurves !== undefined)
            baseCurves.set(answer.value, latestBaseCurves);
          return answer;
        } finally {
          latestBaseCurves = saved;
        }
      },
      placeContacts: (_unit, props) =>
        context.service("stagingCompilation.places", AutoMovieKinematicsContactPlacing.place, staged(context, props)),
      solvePose: poseFor(context, debit),
      layApproach: layApproach(context),
      moveMass: (unit, props) =>
        (moveMassRecord ??= keep("mass", measured(AutoMovieKinematicsMassMovement.move)))(context)(unit, props),
      // The reader's read and release functions capture the laws and link
      // trajectories. Its public bounds alone cannot identify those forces.
      fly: (unit, props) => props.outside === null
        ? (plainFlightRecord ??= keep("flight", fly))(context)(unit, props)
        : context.service("stagingCompilation.flight", fly,
            trial ? { ...props, outside: measureFlightForces(props.outside, trial) } : props),
      fitLayer: (dressing, layer) =>
        (fitting ??= registerFitting(records))(context, trial)(dressing, layer),
      // A fitted support samples the current carrier on the solver's clock.
      // Its targets cannot be identified by the sheet's neutral shape.
      simulateLoose: (unit, props) => {
        if (!props.supports?.length)
          return (simulateLooseRecord ??= keep("loose", simulate))(context)(unit, props);
        if (!trial) return context.service("stagingCompilation.loose", simulate, props);
        // Each support can retain its last target through the next read.
        const held = new Map<number, () => void>();
        const supports = props.supports.map((support, index): AutoMoviePhysicsLooseSimulation.ISupport => ({
          ...support,
          read(second, side) {
            debit!("operations");
            const row = support.read(second, side);
            const drop = row && trial.hold(row.buffer);
            const previous = held.get(index);
            if (drop) held.set(index, drop);
            else held.delete(index);
            previous?.();
            if (row && drop) {
              debit!("traversed", row.byteLength);
              debit!("operations", row.length);
            }
            return row;
          },
        }));
        try {
          return context.service("stagingCompilation.loose", simulate, { ...props, supports });
        } finally {
          for (const release of held.values()) release();
        }
      },
      followLoose: (unit, props) =>
        (followLooseRecord ??= keep("lag", measured(AutoMoviePhysicsLooseFollowing.follow)))(context)(unit, props),
      prepareClearance: (_unit, { rigs }) => {
        if (rigs.length === 0) return AutoMovieKinematicsClearanceMeasuring.prepare({ rigs });
        const { prepareRigClearance, prepareAssembledClearance } = openClearance();
        if (rigs.length === 1) {
          const rig = rigs[0]!;
          return prepareRigClearance(context, { rig, key: rigKey(rig) });
        }
        return prepareAssembledClearance(context, { rigs, keys: rigs.map(rigKey) });
      },
      // Ephemeral per-round diff helpers run unrecorded to avoid record thrashing. Observers still see each run.
      measureClearances: (_unit, props) =>
        context.service("stagingCompilation.clearances", measureClearances, props),
      checkBase,
      writeMotion: (unit, props) => writeMotion(context, { unit, props }),
      reportStaging: (unit, props) => {
        const { onCorrections, ...plainProps } = props;
        const answer = reportStaging(context, { unit, props: plainProps });
        if (!answer.success) return answer;
        const { report, facts } = answer.value;
        if (facts !== undefined) onCorrections?.(facts);
        return { ...answer, value: report };
      },
      cutPhases: debit
        ? (props) => cut({
            ...props,
            onBoundary: () => {
              debit("boundaries");
              props.onBoundary?.();
            },
          })
        : cut,
      readHolders: AutoMovieKinematicsHolderReading.read,
      orderStretches: AutoMovieKinematicsStretchOrder.bind(),
      orderSolve: AutoMovieKinematicsSolveOrder.order,
      readContacts: Object.assign(
        (props: AutoMovieKinematicsContactReading.IProps) =>
          AutoMovieKinematicsContactReading.read({ ...props, staging: wrapStaging(props.staging) }),
        {
          prepareContactStage: <
            Stage extends { readonly bodies: readonly { readonly rig: IAutoMovieResolvedRig }[] },
          >(
            stage: Stage,
          ): Stage => ("statements" in stage && !stagingNeedsSurfaces(stage as unknown as IAutoMovieResolvedStaging)
            ? stage
            : wrapStage(stage)),
        },
      ),
      measureSupport: AutoMovieKinematicsMassSupport.measure,
      boundReach: AutoMovieKinematicsReach.bound,
      shapeStep: AutoMovieKinematicsEasedStep.shape,
      joinPoses: AutoMovieKinematicsPoseJoining.join,
      readClearances: AutoMovieKinematicsClearanceMeasuring.read,
      findWay,
      foldMotion: AutoMovieKinematicsMotionFolding.fold,
      sweepTree: AutoMovieKinematicsTreeSweep.sweep,
      placeFrames: (props) =>
        AutoMovieKinematicsFrameReading.place(props.frames.some(projects) ? wrapStage(props) : props),
      prepareSurfaces: wrapStage,
      tell: () => undefined,
    };
  };
}

/** Only a projection, including one nested in a derived frame, needs prepared surface lines. */
function projects(frame: IAutoMovieResolvedFrame): boolean {
  return frame.type === "derived" &&
    (frame.rule.type === "projected" || frame.of.some(projects));
}

const RIG_SOLIDS = new WeakMap<IAutoMovieResolvedRig, boolean>();
const RIG_SOLID_SITES = new WeakMap<IAutoMovieResolvedRig, boolean>();
const STAGING_SURFACES = new WeakMap<IAutoMovieResolvedStaging, boolean>();

function rigHasSolids(rig: IAutoMovieResolvedRig): boolean {
  let known: boolean | undefined = RIG_SOLIDS.get(rig);
  if (known === undefined) {
    known = rig.rig.links.some(({ solids }) => solids.length !== 0);
    RIG_SOLIDS.set(rig, known);
  }
  return known;
}

function rigHasSolidSite(rig: IAutoMovieResolvedRig): boolean {
  let known: boolean | undefined = RIG_SOLID_SITES.get(rig);
  if (known === undefined) {
    known = rig.rig.sites?.some(({ surface }) => surface.type === "solid") === true;
    RIG_SOLID_SITES.set(rig, known);
  }
  return known;
}

function stagingHasSolids(staging: IAutoMovieResolvedStaging): boolean {
  for (let i: number = 0; i < staging.bodies.length; ++i)
    if (rigHasSolids(staging.bodies[i]!.rig)) return true;
  return false;
}

/** Whether a staging uses projected frames, surface paths, or solid-surface sites that require surface lines/gaps. */
function stagingNeedsSurfaces(staging: IAutoMovieResolvedStaging): boolean {
  let known: boolean | undefined = STAGING_SURFACES.get(staging);
  if (known !== undefined) return known;
  if (!stagingHasSolids(staging)) {
    STAGING_SURFACES.set(staging, false);
    return false;
  }
  known = false;
  for (let i: number = 0; i < staging.bodies.length; ++i) {
    if (rigHasSolidSite(staging.bodies[i]!.rig)) {
      known = true;
      break;
    }
  }
  if (!known) {
    for (let i: number = 0; i < staging.statements.length; ++i) {
      const entry = staging.statements[i]!;
      if (
        (entry.statement.type === "path" && entry.statement.course.type === "surface") ||
        entry.frames.some(projects)
      ) {
        known = true;
        break;
      }
    }
  }
  STAGING_SURFACES.set(staging, known);
  return known;
}

/** Drop source location without copying when already absent, preserving kept-handle identity. */
function stripLocation(rig: IAutoMovieRig): IAutoMovieRig {
  if (rig.location === undefined) return rig;
  const { location: _location, ...rest } = rig;
  return rest;
}

/** One prepared rig and its findings in local link order. */
type ClearancePart = IAutoMovieStagingResult<
  AutoMovieKinematicsClearanceMeasuring.IPrepared,
  AutoMovieKinematicsClearanceMeasuring.IPrepared
>;

/** A service with its answers in the session. */
type Kept<Props, Value, Fallback> = (
  context: IAutoMovieCompilerQueryContext,
) => (unit: string, props: Props) => IAutoMovieStagingResult<Value, Fallback>;
