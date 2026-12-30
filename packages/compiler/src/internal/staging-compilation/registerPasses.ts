import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRecords,
  IAutoMovieResolvedRig,
  IAutoMovieResolvedStaging,
  IAutoMovieRig,
  IAutoMovieStagingReport,
  IAutoMovieStagingResult,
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

import { equalValues } from "../records/equalValues";
import { borrowSurfaces } from "./borrowSurfaces";
import { registerSurfaces } from "./registerSurfaces";

/**
 * Give each costly service a record in the session, once for all stagings.
 *
 * Ephemeral intra-compilation round helpers (`checkBase`, `measureClearances`)
 * run unrecorded so per-round narrowed incremental diffs never thrash binary
 * encoding, SHA-256, input cloning or `store.beside`. A session observes each
 * run of them as a service. Incremental pose and
 * approach passes (`solvePose`, `layApproach`) stay recorded so unchanged
 * moments reuse across edits, rounds and legs. Canonical declaration rigs and
 * per-rig solid BVHs are shared across all bodies, stagings and shared stores.
 *
 * What the passes tell goes nowhere until a compilation says where it wants it.
 */
export function registerPasses(
  records: IAutoMovieCompilerRecords,
): (
  context: IAutoMovieCompilerQueryContext,
) => AutoMovieKinematicsStepPlaying.IPasses {
  const surfaces: ReturnType<typeof registerSurfaces> = registerSurfaces(
    records,
  );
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
  /** What a service is asked, with the solids of the bodies of its staging at hand. */
  const staged = <Props extends { readonly staging: IAutoMovieResolvedStaging }>(
    context: IAutoMovieCompilerQueryContext,
    props: Props,
  ): Props => ({ ...props, staging: surfaces(context)(props.staging) });

  // Tier 1: Canonical declaration rig admission shared across all bodies, stagings and sessions.
  const admitCanonical = records.record<
    IAutoMovieRig,
    IAutoMovieResolvedRig,
    AutoMovieStagingFindingKind,
    IAutoMovieResolvedRig | null
  >({
    name: "stagingCompilation.canonicalRig",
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
        if (known && equalValues(known.key, key)) return known.part;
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

  const readStaging = keep("reading", AutoMovieKinematicsStagingReading.read);
  const findReads = keep("reads", AutoMovieKinematicsStatementReads.find);
  const layWay = keep("way", AutoMovieKinematicsPathLaying.lay);
  const timeWay = keep("wayTiming", AutoMovieKinematicsPathTiming.time);
  const playWay = keep("wayPlayed", AutoMovieKinematicsPathPlaying.play);
  const solveTimes = keep("times", AutoMovieKinematicsMomentTimes.solve);
  type IBase = AutoMovieKinematicsBaseLaying.IEdition;
  const layBase = records.record<
    { readonly unit: string; readonly props: AutoMovieKinematicsBaseLaying.IProps },
    IBase, AutoMovieStagingFindingKind, IBase
  >({
    name: "stagingCompilation.base",
    settled: true,
    identity: ({ unit }) => unit,
    compute: (context, { props }, before) =>
      AutoMovieKinematicsBaseLaying.revise(
        staged(context, props),
        before ?? undefined,
      ),
  });
  const placeContacts = keep(
    "places",
    AutoMovieKinematicsContactPlacing.place,
    staged,
  );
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
  const cold = (
    current: IAutoMovieCompilerQueryContext,
    input: Question,
  ): Answer =>
    AutoMovieKinematicsPoseSolve.solve(staged(current, input));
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
  ): AutoMovieKinematicsStepPlaying.IPasses["solvePose"] {
    let previous: {
      readonly original: IAutoMovieResolvedStaging;
      readonly owned: IAutoMovieResolvedStaging;
      readonly prepared: IAutoMovieResolvedStaging;
    } | undefined;
    const loans = borrowSurfaces();
    let active = false;
    let solve: typeof AutoMovieKinematicsPoseSolve.solve | undefined;
    const prepare = surfaces(loans.read);
    return (unit, props) => {
      const { boundReach, ...input } = props;
      if (
        boundReach !== undefined &&
        boundReach !== AutoMovieKinematicsReach.bound
      )
        return context.service("stagingCompilation.pose", AutoMovieKinematicsPoseSolve.solve, staged(context, props));
      const outer = solving;
      try {
        solving = active ? cold : (current, owned) => {
          // Any nested execution starts independently, even if it has to
          // revalidate a record without going through the passes again.
          solving = cold;
          active = true;
          const last = previous;
          previous = undefined;
          try {
            const prepared = last && last.original === props.staging &&
                equalValues(last.owned, owned.staging)
              ? last.prepared
              : current.service("stagingCompilation.poseSurfaces", prepare, owned.staging);
            const answer = loans.during(current, () =>
              (solve ??= AutoMovieKinematicsPoseSolve.bind({ kept: true }))({ ...owned, staging: prepared }),
            );
            if (answer.success)
              previous = { original: props.staging, owned: owned.staging, prepared };
            return answer;
          } finally {
            active = false;
          }
        };
        // Compare the detached snapshot, even for the same source object. A
        // caller can change a typed array between two questions in one play.
        input.staging = previous && equalValues(previous.owned, input.staging)
          ? previous.owned
          : poseScope(context, input.staging).value;
        return solvePose(context, { unit, props: input });
      } finally {
        solving = outer;
      }
    };
  }
  const layApproach = keep("approach", AutoMovieKinematicsApproachLaying.lay);
  const moveMass = keep("mass", AutoMovieKinematicsMassMovement.move);
  const fly = keep("flight", AutoMoviePhysicsFlight.fly);
  const simulateLoose = keep("loose", AutoMoviePhysicsLooseSimulation.simulate);
  const followLoose = keep("lag", AutoMoviePhysicsLooseFollowing.follow);
  const writeMotion = keep("motion", AutoMovieKinematicsMotionWriting.write);
  const reportCorrections = new WeakMap<
    IAutoMovieStagingReport,
    AutoMovieKinematicsStagingReporting.ICorrectionFacts
  >();
  let lastReportCorrections: AutoMovieKinematicsStagingReporting.ICorrectionFacts | undefined;
  const reportStaging = records.record<
    { readonly unit: string; readonly props: Omit<AutoMovieKinematicsStagingReporting.IProps, "onCorrections"> },
    IAutoMovieStagingReport,
    AutoMovieStagingFindingKind,
    null
  >({
    name: "stagingCompilation.report",
    settled: true,
    identity: ({ unit }) => unit,
    compute: (context, { props }, before) => {
      let captured: AutoMovieKinematicsStagingReporting.ICorrectionFacts | undefined;
      const prior = before ? reportCorrections.get(before) : undefined;
      const answer = AutoMovieKinematicsStagingReporting.report({
        ...staged(context, props),
        motion: surfaces(context)(props.motion),
        ...(props.previousCorrections === undefined && prior !== undefined
          ? { previousCorrections: prior }
          : {}),
        onCorrections: (facts) => {
          captured = facts;
        },
      });
      if (!answer.success) return { ...answer, value: null };
      if (captured !== undefined) {
        reportCorrections.set(answer.value, captured);
        lastReportCorrections = captured;
      }
      return answer;
    },
  });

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
    return (_unit, props) => {
      const known = previous?.source === props.staging ? previous : undefined;
      const staging = known?.staging ?? wrap(props.staging);
      // Retiming can replace the violations without replacing the requirement rows.
      const last = props.last?.staging === props.staging &&
        props.last.checked.answers.requirements === known?.requirements
        ? { ...props.last, staging } : props.last;
      const result = context.service("stagingCompilation.check", AutoMovieKinematicsBaseChecking.check, {
        ...props,
        staging,
        last,
        ...(last && props.last && props.beside?.includes(props.last)
          ? { beside: props.beside.map((one) => one === props.last ? last : one) } : {}),
      });
      if (result.success) previous = { source: props.staging, staging, requirements: result.value.answers.requirements };
      return result;
    };
  };

  return (context) => {
    const prepareContextSurfaces = surfaces(context);
    const wrapped: Map<object, object> = new Map();
    const wrapStage = <
      Stage extends { readonly bodies: readonly { readonly rig: IAutoMovieResolvedRig }[] },
    >(
      stage: Stage,
    ): Stage => {
      let known: object | undefined = wrapped.get(stage);
      if (known === undefined) {
        known = prepareContextSurfaces(stage);
        wrapped.set(stage, known);
      }
      return known as Stage;
    };
    return {
      admitRig: (_unit, props) => {
        const stripped: IAutoMovieRig = stripLocation(props.rig);
        const canonical = admitCanonical(context, stripped);
        if (
          canonical.value === null ||
          props.keep === undefined ||
          canonical.value.couplings.length === 0
        )
          return canonical;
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
      readStaging: readStaging(context),
      findReads: findReads(context),
      layWay: layWay(context),
      timeWay: timeWay(context),
      playWay: playWay(context),
      solveTimes: solveTimes(context),
      layBase: (unit, props) => {
        const answer = layBase(context, { unit, props });
        return { ...answer, value: answer.value.pieces };
      },
      placeContacts: placeContacts(context),
      solvePose: poseFor(context),
      layApproach: layApproach(context),
      moveMass: moveMass(context),
      fly: fly(context),
      simulateLoose: simulateLoose(context),
      followLoose: followLoose(context),
      prepareClearance: (_unit, { rigs }) => {
        if (rigs.length === 0) return AutoMovieKinematicsClearanceMeasuring.prepare({ rigs });
        if (rigs.length === 1) {
          const rig = rigs[0]!;
          return prepareRigClearance(context, { rig, key: rigKey(rig) });
        }
        return prepareAssembledClearance(context, { rigs, keys: rigs.map(rigKey) });
      },
      // Ephemeral per-round diff helpers run unrecorded to avoid record thrashing. Observers still see each run.
      measureClearances: (_unit, props) =>
        context.service("stagingCompilation.clearances", AutoMovieKinematicsClearanceMeasuring.measure, props),
      checkBase: checkFor(context, wrapStage),
      writeMotion: writeMotion(context),
      reportStaging: (unit, props) => {
        const { onCorrections, ...plainProps } = props;
        const previousCaptured = lastReportCorrections;
        lastReportCorrections = undefined;
        try {
          const answer = reportStaging(context, { unit, props: plainProps });
          if (answer.success) {
            const facts = lastReportCorrections ?? reportCorrections.get(answer.value);
            if (facts !== undefined) onCorrections?.(facts);
          }
          return answer;
        } finally {
          lastReportCorrections = previousCaptured;
        }
      },
      cutPhases: AutoMovieKinematicsPhaseCut.cut,
      readHolders: AutoMovieKinematicsHolderReading.read,
      orderStretches: AutoMovieKinematicsStretchOrder.bind(),
      orderSolve: AutoMovieKinematicsSolveOrder.order,
      readContacts: (props) => AutoMovieKinematicsContactReading.read({ ...props, staging: wrapStage(props.staging) }),
      measureSupport: AutoMovieKinematicsMassSupport.measure,
      boundReach: AutoMovieKinematicsReach.bound,
      shapeStep: AutoMovieKinematicsEasedStep.shape,
      joinPoses: AutoMovieKinematicsPoseJoining.join,
      readClearances: AutoMovieKinematicsClearanceMeasuring.read,
      findWay: AutoMoviePhysicsWaySearch.find,
      foldMotion: AutoMovieKinematicsMotionFolding.fold,
      sweepTree: AutoMovieKinematicsTreeSweep.sweep,
      placeFrames: (props) => AutoMovieKinematicsFrameReading.place(wrapStage(props)),
      prepareSurfaces: wrapStage,
      tell: () => undefined,
    };
  };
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
