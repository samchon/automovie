import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRecords,
  IAutoMovieResolvedRig,
  IAutoMovieResolvedStaging,
  IAutoMovieRig,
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
  type AutoMovieKinematicsStepPlaying,
  AutoMovieKinematicsStretchOrder,
  AutoMovieKinematicsTreeSweep,
} from "@automovie/kinematics";
import {
  AutoMoviePhysicsClearancePreparing,
  AutoMoviePhysicsFlight,
  AutoMoviePhysicsLooseFollowing,
  AutoMoviePhysicsLooseSimulation,
  AutoMoviePhysicsWaySearch,
} from "@automovie/physics";

import { registerSurfaces } from "./registerSurfaces";

/**
 * Give each costly service a record in the session, once for all stagings.
 *
 * Ephemeral intra-compilation round helpers (`checkBase`, `measureClearances`)
 * run unrecorded so per-round narrowed incremental diffs never thrash binary
 * encoding, SHA-256, input cloning or `store.beside`. Incremental pose and
 * approach passes (`solvePose`, `layApproach`) stay recorded so unchanged
 * moments reuse across edits, rounds and legs. Canonical declaration rigs and
 * per-rig solid BVHs are shared across all bodies, stagings and shared stores.
 *
 * What the passes tell goes nowhere until a compilation says where it wants it.
 */
export function registerPasses(
  records: IAutoMovieCompilerRecords,
): (context: IAutoMovieCompilerQueryContext) => AutoMovieKinematicsStepPlaying.IPasses {
  const surfaces: ReturnType<typeof registerSurfaces> = registerSurfaces(records);
  const keep = <Props, Value, Fallback>(
    name: string,
    service: (props: Props) => IAutoMovieStagingResult<Value, Fallback>,
    stand: (context: IAutoMovieCompilerQueryContext, props: Props) => Props = (_context, props) => props,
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
    compute: (_context, rig) => AutoMovieKinematicsRigAdmission.admit({ rig }),
  });
  // Tier 2: Lightweight staging `keep` mask over a canonical rig with follower couplings.
  const admitKeep = records.record<
    {
      readonly rig: IAutoMovieRig;
      readonly digest: string;
      readonly keep: readonly string[];
    },
    IAutoMovieResolvedRig,
    AutoMovieStagingFindingKind,
    IAutoMovieResolvedRig | null
  >({
    name: "stagingCompilation.rig",
    key: ({ rig, digest, keep }) => (digest ? [digest, keep] : { rig, keep }),
    compute: (_context, { rig, keep }) =>
      AutoMovieKinematicsRigAdmission.admit({ rig, keep }),
  });

  // Per-rig clearance solid BVH preparation shared across all stagings and sessions.
  const prepareRigClearance = records.record<
    IAutoMovieResolvedRig,
    AutoMovieKinematicsClearanceMeasuring.IPrepared,
    AutoMovieStagingFindingKind,
    AutoMovieKinematicsClearanceMeasuring.IPrepared
  >({
    name: "stagingCompilation.rigClearance",
    key: (rig) => rig.digest || rig,
    compute: (_context, rig) =>
      AutoMovieKinematicsClearanceMeasuring.prepare({ rigs: [rig] }),
  });

  // Compiler-owned clearance `bodies` snapshot registered directly in `store.kept` so
  // repeated `solvePose` inputs reuse its cached nested digest and owners in O(1)
  // instead of re-encoding and re-cloning every BVH tree and solid core per pose.
  const prepareClearanceBodies = records.record<
    readonly IAutoMovieResolvedRig[],
    AutoMoviePhysicsClearancePreparing.IPrepared,
    AutoMovieStagingFindingKind,
    AutoMoviePhysicsClearancePreparing.IPrepared
  >({
    name: "stagingCompilation.clearanceBodies",
    key: (rigs) => rigs.map((rig) => rig.digest || rig),
    compute: (context, rigs) => ({
      success: true,
      value: assembleClearanceBodies(rigs, (rig) => prepareRigClearance(context, rig)),
    }),
  });

  // Assembled multi-rig clearance (`{ bodies, first, rules }` + shifted findings) cached
  // per immutable ordered rig selection so repeated `prepareClearance` calls across legs,
  // steps and pose rounds perform zero re-allocation, parent rebasing, or finding shifting.
  const prepareAssembledClearance = records.record<
    readonly IAutoMovieResolvedRig[],
    AutoMovieKinematicsClearanceMeasuring.IPrepared,
    AutoMovieStagingFindingKind,
    AutoMovieKinematicsClearanceMeasuring.IPrepared
  >({
    name: "stagingCompilation.clearanceAssembly",
    key: (rigs) => rigs.map((rig) => rig.digest || rig),
    compute: (context, rigs) =>
      assembleClearance(
        rigs,
        (rig) => prepareRigClearance(context, rig),
        prepareClearanceBodies(context, rigs).value,
      ),
  });

  const readStaging = keep("reading", AutoMovieKinematicsStagingReading.read);
  const findReads = keep("reads", AutoMovieKinematicsStatementReads.find);
  const layWay = keep("way", AutoMovieKinematicsPathLaying.lay);
  const timeWay = keep("wayTiming", AutoMovieKinematicsPathTiming.time);
  const playWay = keep("wayPlayed", AutoMovieKinematicsPathPlaying.play);
  const solveTimes = keep("times", AutoMovieKinematicsMomentTimes.solve);
  const layBase = keep("base", AutoMovieKinematicsBaseLaying.lay, staged);
  const placeContacts = keep("places", AutoMovieKinematicsContactPlacing.place, staged);
  const solvePose = keep<
    Omit<AutoMovieKinematicsPoseSolve.IProps, "boundReach">,
    AutoMovieKinematicsPoseSolve.ISolved,
    AutoMovieKinematicsPoseSolve.ISolved
  >("pose", AutoMovieKinematicsPoseSolve.solve, staged);
  const layApproach = keep("approach", AutoMovieKinematicsApproachLaying.lay);
  const moveMass = keep("mass", AutoMovieKinematicsMassMovement.move);
  const fly = keep("flight", AutoMoviePhysicsFlight.fly);
  const simulateLoose = keep("loose", AutoMoviePhysicsLooseSimulation.simulate);
  const followLoose = keep("lag", AutoMoviePhysicsLooseFollowing.follow);
  const writeMotion = keep("motion", AutoMovieKinematicsMotionWriting.write);
  const reportStaging = keep(
    "report",
    AutoMovieKinematicsStagingReporting.report,
    (context, props) => ({ ...staged(context, props), motion: surfaces(context)(props.motion) }),
  );

  return (context) => ({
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
        digest: isClean ? canonical.value.digest : "",
        keep: normalized,
      });
    },
    readStaging: readStaging(context),
    findReads: findReads(context),
    layWay: layWay(context),
    timeWay: timeWay(context),
    playWay: playWay(context),
    solveTimes: solveTimes(context),
    layBase: layBase(context),
    placeContacts: placeContacts(context),
    // Strip the non-plain `boundReach` callback before recording; `warmPose` falls back to `AutoMovieKinematicsReach.bound`.
    solvePose: (unit, props) => {
      if (props.boundReach === undefined) return solvePose(context)(unit, props);
      const { boundReach: _boundReach, ...rest } = props;
      return solvePose(context)(unit, rest);
    },
    layApproach: layApproach(context),
    moveMass: moveMass(context),
    fly: fly(context),
    simulateLoose: simulateLoose(context),
    followLoose: followLoose(context),
    prepareClearance: (_unit, { rigs }) =>
      rigs.length === 0
        ? emptyClearance()
        : prepareAssembledClearance(context, rigs),
    // Ephemeral per-round diff helpers run unrecorded to avoid record thrashing.
    measureClearances: (_unit, props) =>
      AutoMovieKinematicsClearanceMeasuring.measure(props),
    checkBase: (_unit, props) =>
      AutoMovieKinematicsBaseChecking.check(staged(context, props)),
    writeMotion: writeMotion(context),
    reportStaging: reportStaging(context),
    cutPhases: AutoMovieKinematicsPhaseCut.cut,
    readHolders: AutoMovieKinematicsHolderReading.read,
    orderStretches: AutoMovieKinematicsStretchOrder.order,
    orderSolve: AutoMovieKinematicsSolveOrder.order,
    readContacts: (props) => AutoMovieKinematicsContactReading.read(staged(context, props)),
    measureSupport: AutoMovieKinematicsMassSupport.measure,
    boundReach: AutoMovieKinematicsReach.bound,
    shapeStep: AutoMovieKinematicsEasedStep.shape,
    joinPoses: AutoMovieKinematicsPoseJoining.join,
    readClearances: AutoMovieKinematicsClearanceMeasuring.read,
    findWay: AutoMoviePhysicsWaySearch.find,
    foldMotion: AutoMovieKinematicsMotionFolding.fold,
    sweepTree: AutoMovieKinematicsTreeSweep.sweep,
    placeFrames: (props) => AutoMovieKinematicsFrameReading.place(surfaces(context)(props)),
    prepareSurfaces: surfaces(context),
    tell: () => undefined,
  });
}

/** Drop source location without copying when already absent, preserving kept-handle identity. */
function stripLocation(rig: IAutoMovieRig): IAutoMovieRig {
  if (rig.location === undefined) return rig;
  const { location: _location, ...rest } = rig;
  return rest;
}

/** Fresh empty clearance preparation for a staging with zero bodies. */
function emptyClearance(): IAutoMovieStagingResult<
  AutoMovieKinematicsClearanceMeasuring.IPrepared,
  AutoMovieKinematicsClearanceMeasuring.IPrepared
> {
  return {
    success: true,
    value: {
      bodies: {
        links: [],
        faults: [],
        balls: new Float64Array(0),
        trees: [],
        cores: [],
      },
      first: new Int32Array(0),
      rules: [],
    },
  };
}

/** Concatenate per-rig clearance `bodies` payloads in O(total links). */
function assembleClearanceBodies(
  rigs: readonly IAutoMovieResolvedRig[],
  prepareOne: (
    rig: IAutoMovieResolvedRig,
  ) => IAutoMovieStagingResult<
    AutoMovieKinematicsClearanceMeasuring.IPrepared,
    AutoMovieKinematicsClearanceMeasuring.IPrepared
  >,
): AutoMoviePhysicsClearancePreparing.IPrepared {
  if (rigs.length === 0) return emptyClearance().value.bodies;
  if (rigs.length === 1) return prepareOne(rigs[0]!).value.bodies;
  const parts = rigs.map(prepareOne);
  let totalLinks: number = 0;
  for (const part of parts) totalLinks += part.value.bodies.links.length;
  const links: AutoMoviePhysicsClearancePreparing.ILink[] = [];
  const faults: (string | null)[] = [];
  const balls: Float64Array = new Float64Array(totalLinks * 4);
  const trees: (readonly (Float64Array | null)[])[] = [];
  const cores: AutoMoviePhysicsClearancePreparing.IPrepared["cores"][number][] = [];

  for (let i: number = 0; i < parts.length; ++i) {
    const part = parts[i]!;
    const begin: number = links.length;
    const { bodies } = part.value;
    for (const link of bodies.links)
      links.push(
        link.parent < 0 ? link : { ...link, parent: begin + link.parent },
      );
    faults.push(...bodies.faults);
    balls.set(bodies.balls, begin * 4);
    trees.push(...bodies.trees);
    cores.push(...bodies.cores);
  }
  return { links, faults, balls, trees, cores };
}

/** Concatenate per-rig cached clearance offsets, rules and shifted findings over kept `bodies`. */
function assembleClearance(
  rigs: readonly IAutoMovieResolvedRig[],
  prepareOne: (
    rig: IAutoMovieResolvedRig,
  ) => IAutoMovieStagingResult<
    AutoMovieKinematicsClearanceMeasuring.IPrepared,
    AutoMovieKinematicsClearanceMeasuring.IPrepared
  >,
  bodies: AutoMoviePhysicsClearancePreparing.IPrepared,
): IAutoMovieStagingResult<
  AutoMovieKinematicsClearanceMeasuring.IPrepared,
  AutoMovieKinematicsClearanceMeasuring.IPrepared
> {
  if (rigs.length === 0) return emptyClearance();
  if (rigs.length === 1) {
    const part = prepareOne(rigs[0]!);
    return {
      ...part,
      value: {
        ...part.value,
        bodies,
      },
    };
  }
  const parts = rigs.map(prepareOne);
  const first: Int32Array = new Int32Array(parts.length);
  const rules: AutoMovieKinematicsClearanceMeasuring.IPrepared["rules"][number][] = [];
  const errors: AutoMovieKinematicsStepPlaying.IFinding[] = [];
  const warnings: AutoMovieKinematicsStepPlaying.IFinding[] = [];
  let begin: number = 0;

  for (let i: number = 0; i < parts.length; ++i) {
    const part = parts[i]!;
    first[i] = begin;
    rules.push(part.value.rules[0] ?? []);
    const offset: number = begin;
    const shift = (
      finding: AutoMovieKinematicsStepPlaying.IFinding,
    ): AutoMovieKinematicsStepPlaying.IFinding =>
      offset > 0 &&
      finding.segments[0] === "links" &&
      typeof finding.segments[1] === "number"
        ? {
            ...finding,
            segments: ["links", offset + finding.segments[1], ...finding.segments.slice(2)],
          }
        : finding;
    if (!part.success) errors.push(...part.errors.map(shift));
    if (part.warnings) warnings.push(...part.warnings.map(shift));
    begin += part.value.bodies.links.length;
  }

  const value: AutoMovieKinematicsClearanceMeasuring.IPrepared = {
    bodies,
    first,
    rules,
  };
  const beside = warnings.length === 0 ? {} : { warnings };
  return errors.length === 0
    ? { success: true, value, ...beside }
    : { success: false, value, errors, ...beside };
}

/** A service with its answers in the session. */
type Kept<Props, Value, Fallback> = (
  context: IAutoMovieCompilerQueryContext,
) => (unit: string, props: Props) => IAutoMovieStagingResult<Value, Fallback>;
