import type {
  AutoMovieCompilerSide,
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedClearance,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedRig,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import type {
  AutoMoviePhysicsClearancePreparing,
  AutoMoviePhysicsClearanceProof,
} from "@automovie/physics";

import type { IMovementGround } from "../internal/clearance-measuring/IMovementGround";
import { joinSolids } from "../internal/clearance-measuring/joinSolids";
import { measureClearances } from "../internal/clearance-measuring/measureClearances";
import { prepareReader } from "../internal/clearance-measuring/prepareReader";
import { prepareSolids } from "../internal/clearance-measuring/prepareSolids";
import type { IBodyCurves } from "../internal/staged-motion/IBodyCurves";
import type { AutoMovieKinematicsStatementMeasuring } from "./AutoMovieKinematicsStatementMeasuring";

/**
 * Tell what every two links have to keep, and whether a movement keeps it.
 *
 * One table decides the gap of a pair, and the report reads the same one. So a movement that is
 * mended here is not found again there.
 */
export namespace AutoMovieKinematicsClearanceMeasuring {
  /** A movement with what says which distances count. */
  export interface IMovement {
    /** The staging that was read. */
    readonly staging: IAutoMovieResolvedStaging;

    /** The seconds of all moments and the phases between them. */
    readonly schedule: IAutoMovieResolvedSchedule;

    /** The movement of every body as it would be played. */
    readonly pieces: readonly IAutoMovieResolvedPieces[];

    /** What `prepare` has found for the rigs of its bodies. */
    readonly prepared: IPrepared;

    /**
     * What all movements of this staging at these seconds have in common, where somebody measures
     * several of them. Absent, it is found for this one.
     */
    readonly ground?: IMovementGround;

    /**
     * Original meeting numbers in order when the only other statements are
     * resolved instants and measure goals. Absent for a general staging.
     */
    readonly meetings?: readonly number[];
  }

  /** What follows from the rigs of all bodies alone. */
  export interface IPrepared {
    /** The solids of all links, body behind body in the order of the rigs. */
    readonly bodies: AutoMoviePhysicsClearancePreparing.IPrepared;

    /** Number of the first link of each body among them. */
    readonly first: Int32Array;

    /** What the rig of each body states between its own solids. */
    readonly rules: readonly (readonly IRule[])[];
  }

  /** A relation that a rig states between its own solids. */
  export interface IRule {
    /** Whether both groups keep a distance, or the first one stays inside the second. */
    readonly type: "apart" | "inside";

    /** One group. */
    readonly a: IParts;

    /** The other group. */
    readonly b: IParts;

    /** Metres. */
    readonly gap: number;

    /** Greatest error that counts as met, metres. */
    readonly tolerance: number;
  }

  /** Parts of a rig by their numbers. */
  export interface IParts {
    /** Whole links. */
    readonly links: readonly number[];

    /** Single solids in the order of the rig. */
    readonly solids: readonly number[];
  }

  /** What is measured. */
  export interface IProps extends IMovement {
    /** The bodies whose movement is looked at. Each pair has one of them at least. */
    readonly moving: readonly ISpan[];

    /**
     * Bodies whose movement is not found yet. A pair with one of them is left out, because
     * whoever finds that movement looks at the pair.
     */
    readonly later: readonly ISpan[];

    /**
     * An earlier look at the same staging, or `null`. A pair that was looked at there and whose links
     * have not moved to each other may supply a lower bound. The ordered observations of a
     * search stand only when its entire placement and pose budget are the same.
     */
    readonly last: ILast | null;

    /**
     * The most recent complete search of this play when the intervening
     * step needed only box bounds. It can supply a whole ordered search,
     * never individual bounds or a subset of its observations.
     */
    readonly lastSearch?: ILast;
  }

  /** A time of one body. */
  export interface ISpan {
    /** Number of the body. */
    readonly body: number;

    /** Seconds. */
    readonly interval: IAutoMovieMotionInterval;
  }

  /** An earlier look. */
  export interface ILast extends Pick<
    IProps,
    "schedule" | "pieces" | "moving" | "later"
  > {
    /** Staging edition of a complete look, required to replay its findings. */
    readonly staging?: IAutoMovieResolvedStaging;

    /** What was found. */
    readonly measured: IMeasurements;

    /** Findings that accompany this answer when the same look is used again. */
    readonly findings?: readonly IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[];
  }

  /** A result for two links, with the original readings where several were joined. */
  export interface IMeasured extends IUnitMeasurement {
    readonly parts?: readonly IUnitMeasurement[];
  }

  /** A distance and the question that produced it, when available for another look. */
  export interface IUnitMeasurement extends IDuty {
    /** The distance. */
    readonly clearance: IAutoMovieResolvedClearance;

    /** Absent on a finding without a reusable measurement. */
    readonly proof?: IPairProof;
  }

  /** A shared budget belongs to the complete result, never to one link in isolation. */
  export interface IMeasurements extends ReadonlyArray<IMeasured> {
    /** Filtering or copying individual readings loses permission to replay a shared search. */
    readonly searches?: ReadonlyMap<IPairProof, ISearchEntry>;
  }

  /** Position of a unit pair in one complete search, before any link readings were joined. */
  export interface ISearchEntry {
    readonly search: IPairSearch;
    readonly pair: number;
  }

  /** The ordered placement behind a shared search for every breach, including each carrier. */
  export interface IPairSearch {
    /** Number of pairs sharing the cuts and the per-slack pose budgets. */
    readonly size: number;
    /** The relevant rigs and the played curves that determine all knots and jumps. */
    readonly paths: readonly {
      readonly rig: IAutoMovieResolvedRig;
      readonly curves: IBodyCurves;
    }[];
  }

  /** One complete search for all breaches of two units in the same staging. */
  export interface IPairProof {
    /** Solid numbers of the first and second link in their respective rigs. */
    readonly a: readonly number[];
    readonly b: readonly number[];
    readonly type: "clear" | "solid" | "inside";
    readonly isFirstInside: boolean;
    /** Metres. */
    readonly slack: number;
    /** Seconds. The search budget follows from this resolution and the domain. */
    readonly resolution: number;
    /** Seconds searched, including the clear space between breach brackets. */
    readonly domain: IAutoMovieMotionInterval;
    /** Requires the original collection's search entry to account for its siblings. */
    readonly budgeted?: true;
    /** Rigs that assigned the solid numbers, also for independent box bounds. */
    readonly rigs?: readonly [IAutoMovieResolvedRig, IAutoMovieResolvedRig];
    /** Missing placement of each unit, in the original direction. An exhausted search has neither. */
    readonly absent?: readonly [string | null, string | null];
    /** Number of readings required to account for this search. */
    readonly count: number;
    /** Position before neighbouring readings were joined for the report. */
    readonly index: number;
    /** Observations at the two ends of a breach bracket, needed to rejoin it. */
    readonly startsBelow?: boolean;
    readonly endsBelow?: boolean;
  }

  /** What follows from a distance that is too small. */
  export interface IDuty {
    /**
     * Whether another way is looked for. What is known to touch, to be stopped or to be
     * passed through is never led around.
     */
    readonly away: boolean;

    /** Which side leaves its way, as the author states it, or `null` when nobody does. */
    readonly yields: "a" | "b" | "both" | null;
  }

  /** What is asked at one second. */
  export interface IAt {
    /** The second. */
    readonly second: number;

    /** From which side a change at this second is read. */
    readonly side: AutoMovieCompilerSide;

    /** Pairs that count however far they are, with the gap that was asked for last. */
    readonly named: readonly INamed[];

    /** Bodies whose alternative poses must be checked before distance can exclude a global pair. */
    readonly alternate?: ReadonlySet<number>;
  }

  /** A pair that was found too near before. */
  export interface INamed extends Pick<IAutoMovieResolvedClearance, "a" | "b"> {
    /** Metres. The gap of the table counts where it is larger. */
    readonly gap: number;
  }

  /** Pairs with known places and the findings for this side of the movement. */
  export interface IReading extends AutoMovieKinematicsStatementMeasuring.ISolids {
    readonly findings: readonly IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[];
  }

  /** Tells which pairs count in one movement. */
  export interface IReader {
    /**
     * List the pairs that a pose at one second has to hear.
     *
     * Beside the named pairs and global pairs involving an alternate pose, these are all whose links
     * are no farther from each other than they are large, by the balls around them. A pose that goes farther
     * than that is found by `measure` behind it, and the pair is then named.
     *
     * A pair of links counts once. Where solids of one link keep unlike gaps, the least one counts
     * for the link, so that nothing is held off that may come near. `measure` tells them apart.
     *
     * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
     *
     * Returned by `AutoMovieKinematicsClearanceMeasuring.read` (`src/internal/clearance-measuring/prepareReader.ts`) and backed by `pairsNear`. Filters active rig/staging pairs for any rig without subject logic and delegates solid geometry to `@automovie/physics`.
     *
     * Gap: `find(props)` performs lazy `once()` slice preparation on the first `at()` read rather than preparing demanded state upfront, and HEAD has no full green Engine CI run (`52459461403` at `98ac3431c2c5d71b387e19444ea44a2d1f9e0115` is red). Owner: Kinematics (`clearance-measuring`).
     *
     * - satisfied: false
     *
     * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
     *
     * Checklist over `prepareReader.ts` (`find` + `once`) and `pairsNear.ts`:
     * - Demand and early exits | used | Binary-searches `slices` in `O(log S)` and returns empty pairs immediately when `second` is outside all slices; skips placing links when `pairs.length === 0` (`AutoMovieKinematicsClearanceMeasuring.test.ts#empty pair selections keep travel findings without placing a single link`).
     * - Staging and prepared readers | unresolved | Counterexample: `prepareReader.ts` lines 75-115 defer `pieces.filter(...)`, `AutoMovieKinematicsLinkTravel.prepare(..., "places")`, `table.pairsOf(...)`, and `owners` construction to first `at()` read via `once()`, violating zero-preparation-on-first-read for demanded playback/query state; each uncached slice also scans all `pieces` linearly `O(P)`. Owner: Kinematics (`clearance-measuring`).
     * - Independent groups, shared results and proofs | used | Adjacent slices sharing identical non-parted `pieces` reuse `previous.span` via `samePieces`; `ranked` map shares ranked pair lists per `laws` table entry.
     * - Cancellation and backpressure | inapplicable | Synchronous single-instant query.
     * - Declared motion, closed forms, solving unknowns, simulation | used | Evaluates prepared link-travel curves and bounding-sphere proximity tests directly without solving or simulation.
     * - Pruning, active traversal, stable order | used | Bounding-sphere broadphase rejects distant link pairs before narrowphase while preserving named and `alternate` pairs in deterministic order.
     * - Packing, symmetry, repetition, shared topology, selective detail, flat expressions, copy avoidance | unresolved | `pairsNear` allocates fresh result arrays per read and `once()` allocates intermediate `Set`/`Int32Array` on first slice hit; mesh packing/symmetry/shared topology/selective detail are inapplicable. Owner: Kinematics (`clearance-measuring`).
     * - Simplify inner calculations and approximation methods (algebra, recurrences, analytic derivatives, feasible ranges, bounded search, root isolation, linear programming, block solves, shared factors, stopping at tolerance, direct extrema, adaptive subdivision, interpolation, fits, exact fallback) | inapplicable | Single-instant indexed lookup and conservative bounding-sphere distance test; discontinuities at piece cuts and isolated instants are handled via `begin`/`finish` slice selectors and `side`.
     * - Final error check | used | Preserves one-sided piece cuts and isolated instants (`AutoMovieKinematicsClearanceMeasuring.test.ts#a changed path at a piece cut keeps the two one-sided pair sets`, `#the order of the seconds changes no reading, within pieces that go on and where the path changes`).
     * - Reuse (primitives, indexes, lifetimes, invalidation, no global caches) | used | Reader-scoped closure with no module-level cache or `WeakMap`.
     * - Work counts and controls (cold/reads/edits/fallback/release, calls, allocations, copies, peak/retained bytes, N vs 2N, memory layout, instancing, GPU) | unresolved | `AutoMovieKinematicsClearanceMeasuring.test.ts` checks reuse of shared placement across unchanged pieces, but lacks N vs 2N pair/piece scaling guards, allocation bounds, and an explicit zero-first-read-prep control; instancing and GPU are inapplicable. Owner: Kinematics (`clearance-measuring`).
     *
     * - satisfied: false
     *
     * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
     *
     * Binary-searches `slices` by `(second, side)` and reuses cached `ITravelSlice` across repeated reads in any order. Unsatisfied because first read of each slice runs lazy `AutoMovieKinematicsLinkTravel.prepare` and `O(P)` `pieces.filter`, work-count controls are incomplete, and HEAD has no full green Engine CI run. Owner: Kinematics (`clearance-measuring`).
     *
     * - satisfied: false
     */
    readonly at: (props: IAt) => IReading;

    /**
     * List the pairs of links with their gaps over a time, cut where these change.
     *
     * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
     *
     * Returned by `AutoMovieKinematicsClearanceMeasuring.read` (`src/internal/clearance-measuring/prepareReader.ts`) via `listStages` and `table.pairsOf`. General across all rigs and clearance laws without subject logic.
     *
     * Gap: HEAD has no full green Engine CI run (`52459461403` at `98ac3431c2c5d71b387e19444ea44a2d1f9e0115` is red), and repeated `during()` queries rebuild pair arrays per interval. Owner: Kinematics (`clearance-measuring`).
     *
     * - satisfied: false
     *
     * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
     *
     * Checklist over `prepareReader.ts` lines 40-50 (`during`):
     * - Demand, early exits and staging | used | `read(props, "stages")` avoids all link-travel preparation (`AutoMovieKinematicsClearanceMeasuring.test.ts#a stage schedule needs no link travel and unchanged pieces share one placement`) and `listStages` visits only intervals overlapping `interval`.
     * - Shared results and proofs, copy avoidance | unresolved | Counterexample: `prepareReader.ts` lines 42-49 invoke `table.pairsOf(table.during(table.times[index]!), table.moves)` anew on every `during(interval)` call without memoizing per `table.times[index]` slot, rebuilding stage pair lists on repeated queries. Owner: Kinematics (`clearance-measuring`).
     * - Independent groups, cancellation, backpressure, declared motion, closed forms, solving unknowns, simulation, packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, inner calculation simplifications, approximation methods | inapplicable | Indexed interval table slicing over pre-partitioned `table.times`; preserves exact declared law cut order.
     * - Final error check | used | Exact interval cuts at statement law changes (`AutoMovieKinematicsClearanceMeasuring.test.ts#the gaps over a time are cut where a statement changes them`).
     * - Reuse (no global caches) | used | Reader-scoped over `table` with no global cache or `WeakMap`.
     * - Work counts and controls (cold/reads/edits/fallback/release, calls, allocations, copies, peak/retained bytes, N vs 2N, memory layout, instancing, GPU) | unresolved | No work-count guard proves zero rebuilds on repeated `during()` calls or bounds N vs 2N stage-count scaling; instancing and GPU are inapplicable. Owner: Kinematics (`clearance-measuring`).
     *
     * - satisfied: false
     *
     * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
     *
     * Slices pre-built `table.times` over `interval` without running poses or link travel. Unsatisfied because `table.pairsOf(...)` is recomputed on every `during()` call instead of memoized per stage index, repeated-read work-count guards are absent, and HEAD has no full green Engine CI run. Owner: Kinematics (`clearance-measuring`).
     *
     * - satisfied: false
     */
    readonly during: (interval: IAutoMovieMotionInterval) => readonly IStage[];

    /**
     * List curve and law changes, reversals, span midpoints and drawn frames for a way search.
     *
     * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
     *
     * Returned by `AutoMovieKinematicsClearanceMeasuring.read` (`src/internal/clearance-measuring/prepareReader.ts`) via `seenSeconds` and `readerCuts`. Derives observation instants from curve knots, reversals, law cuts and tolerance without subject logic.
     *
     * Gap: HEAD has no full green Engine CI run (`52459461403` at `98ac3431c2c5d71b387e19444ea44a2d1f9e0115` is red) and lacks work-count guards. Owner: Kinematics (`clearance-measuring`).
     *
     * - satisfied: false
     *
     * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
     *
     * Checklist over `prepareReader.ts` lines 39, 51-52 (`seconds`):
     * - Demand, early exits and staging | used | Available via `read(props, "stages")` with zero link-travel preparation; filters `readerCuts` to the requested `interval`.
     * - Reuse, shared results and proofs | used | Caches per-curve reversal roots in reader-owned `turnsCache: Map<IAutoMovieStagedCurve, ...>` without global state.
     * - Independent groups, cancellation, backpressure, solving unknowns, simulation, packing, symmetry, repetition, shared topology, selective detail, flat expressions, linear programming, block solves, approximation fits | inapplicable | Deterministic schedule extraction over existing cubic curves and law cut times.
     * - Closed forms, root isolation, discontinuities, stable order | used | Isolates cubic derivative reversal roots analytically per piece and includes both sides of law changes in ascending order (`AutoMovieKinematicsClearanceMeasuring.test.ts#samples a reversal and both sides of a law change between drawn frames`).
     * - Copy avoidance, pruning, active traversal | unresolved | `readerCuts` scans `pieces` linearly per `seconds(interval)` query without a piece-interval index and allocates a new sorted array each call. Owner: Kinematics (`clearance-measuring`).
     * - Final error check | used | Includes exact knot, reversal, law-change, midpoint and drawn-frame instants within `interval`.
     * - Work counts and controls (cold/reads/edits/fallback/release, calls, allocations, copies, peak/retained bytes, N vs 2N, memory layout, instancing, GPU) | unresolved | No work-count guard verifies `turnsCache` hit counts on repeated `seconds()` queries or N vs 2N piece scaling; instancing and GPU are inapplicable. Owner: Kinematics (`clearance-measuring`).
     *
     * - satisfied: false
     *
     * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
     *
     * Reuses reader-scoped `turnsCache` across repeated `seconds()` queries without solving or link travel and holds no global cache. Unsatisfied because `readerCuts` scans `pieces` linearly per query, no work-count guard proves `turnsCache` reuse vs recomputation, and HEAD has no full green Engine CI run. Owner: Kinematics (`clearance-measuring`).
     *
     * - satisfied: false
     */
    readonly seconds: (interval: IAutoMovieMotionInterval) => readonly number[];
  }

  /** The pairs that count until a second. */
  export interface IStage {
    /** The second. */
    readonly until: number;

    /** The pairs, by the numbers of the links in `prepared`. */
    readonly pairs: readonly IStagePair[];
  }

  /** Two links with what they have to keep. */
  export interface IStagePair extends IDuty {
    /** The links and the gap. */
    readonly pair: AutoMoviePhysicsClearanceProof.IPair;

    /** Number of the statement that decided it, or -1. */
    readonly statement: number;
  }

  /**
   * Prepare the solids of all bodies, and read what their rigs state of them.
   *
   * It reads no movement and no second, so one answer serves a whole staging. What is wrong
   * with a solid is told here once, and its pairs are untested.
   *
   * @param props.rigs The rig of each body, in the order of the staging.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * Implemented in `src/internal/clearance-measuring/prepareSolids.ts`. Extracts rig-local self-clearance rules and delegates solid collision-shape preparation directly to `AutoMoviePhysicsClearancePreparing.prepare` without reading movement curves or subject names.
   *
   * Gap: HEAD has no full green Engine CI run (`52459461403` at `98ac3431c2c5d71b387e19444ea44a2d1f9e0115` is red) and lacks work-count guards. Owner: Kinematics (`clearance-measuring`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Checklist over `prepareSolids.ts`:
   * - Demand, early exits and staging | used | Prepares link solids and rig-local clearance rules once per rig/staging before movement compilation, reading zero motion curves or timestamps.
   * - Independent groups, shared results and proofs | used | Supports per-rig preparation combined later by `join()` so unchanged rigs are never re-prepared across stagings.
   * - Cancellation, backpressure, solving unknowns, simulation, inner calculation simplifications, approximation methods | inapplicable | Pure rig-solid preparation delegating geometry/collision construction to `@automovie/physics`.
   * - Declared motion, closed forms, packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, copy avoidance, stable order | used | Preserves declared rig and link order in flat `first: Int32Array`; delegates solid representation to `@automovie/physics`.
   * - Final error check | used | Preserves ordered solid preparation findings from `@automovie/physics`; verified bit-identical to `join()` in `AutoMovieKinematicsClearanceMeasuring.test.ts#rigs that were prepared one by one are joined to the bit as if all their links had been one list`.
   * - Reuse (shared primitives, no global caches) | used | Delegates directly to `AutoMoviePhysicsClearancePreparing.prepare`; stateless with no global cache or `WeakMap`.
   * - Work counts and controls (cold/reads/edits/fallback/release, calls, allocations, copies, peak/retained bytes, N vs 2N, memory layout, instancing, GPU) | unresolved | No work-count guard verifies O(L) linear link/solid scaling (N vs 2N) or zero re-preparation on single-rig reuse; instancing and GPU are inapplicable. Owner: Kinematics (`clearance-measuring`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Prepares Physics solid descriptors and `first` link index offsets once before playback with no global caches, and supports per-rig reuse via `join`. Unsatisfied because work-count controls are missing and HEAD has no full green Engine CI run. Owner: Kinematics (`clearance-measuring`).
   *
   * - satisfied: false
   */
  export function prepare(
    props: { readonly rigs: readonly IAutoMovieResolvedRig[] },
  ): IAutoMovieStagingResult<IPrepared, IPrepared> {
    return prepareSolids(props.rigs);
  }

  /**
   * Put the answers of {@link prepare} for single rigs behind each other, as if they had been
   * asked together.
   *
   * No solid is prepared again. Whoever keeps the answer of each rig joins it for every staging
   * in which the rig stands. A finding names its link by the number among all links.
   *
   * @param props.parts The answer for the rig of each body, in the order of the staging.
   * @param props.bodies The solids of these answers, joined by
   *   `AutoMoviePhysicsClearancePreparing.join`.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * Implemented in `src/internal/clearance-measuring/joinSolids.ts`. Concatenates per-rig `IPrepared` metadata (`first` offsets, `rules`, remapped findings) around caller-joined `AutoMoviePhysicsClearancePreparing.IPrepared` without re-preparing any solid or reading subject names.
   *
   * Gap: HEAD has no full green Engine CI run (`52459461403` at `98ac3431c2c5d71b387e19444ea44a2d1f9e0115` is red) and lacks work-count guards proving zero solid re-preparation. Owner: Kinematics (`clearance-measuring`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Checklist over `joinSolids.ts`:
   * - Demand, early exits, staging, shared results and proofs | used | Combines already-prepared single-rig outputs in one linear pass over `parts`, remapping link indices into `first: Int32Array` without re-running `prepareSolids`.
   * - Independent groups, cancellation, backpressure, declared motion, closed forms, solving unknowns, simulation, packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, inner calculation simplifications, approximation methods | inapplicable | Pure index-offset concatenation and finding remapping over pre-prepared per-rig data; preserves deterministic rig order.
   * - Copy avoidance | used | Reuses each rig's `rules` arrays by reference and reuses caller-supplied `bodies` without re-preparing solids.
   * - Final error check | used | Bit-identical output and remapped findings verified against monolithic `prepare` in `AutoMovieKinematicsClearanceMeasuring.test.ts#rigs that were prepared one by one are joined to the bit as if all their links had been one list`.
   * - Reuse (shared primitives, no global caches) | used | Stateless concatenation pairing directly with `AutoMoviePhysicsClearancePreparing.join`; no global cache or `WeakMap`.
   * - Work counts and controls (cold/reads/edits/fallback/release, calls, allocations, copies, peak/retained bytes, N vs 2N, memory layout, instancing, GPU) | unresolved | No work-count guard verifies zero Physics solid preparation calls and O(B) N vs 2N join cost vs monolithic `prepare`; instancing and GPU are inapplicable. Owner: Kinematics (`clearance-measuring`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Concatenates per-rig prepared clearance descriptors once before playback without re-preparing solids or keeping global caches. Unsatisfied because no work-count guard verifies zero re-preparation / linear scaling and HEAD has no full green Engine CI run. Owner: Kinematics (`clearance-measuring`).
   *
   * - satisfied: false
   */
  export function join(props: {
    readonly parts: readonly IAutoMovieStagingResult<IPrepared, IPrepared>[];
    readonly bodies: AutoMoviePhysicsClearancePreparing.IPrepared;
  }): IAutoMovieStagingResult<IPrepared, IPrepared> {
    return joinSolids(props.parts, props.bodies);
  }

  /**
   * Read what every pair keeps over the time of the bodies that are looked at.
   *
   * What a pair has to keep changes with the statements, so the time is cut there and each part
   * is proven for itself. Two links that no box around their ways brings near each other are
   * clear without a pose. The way of every other pair is seen from the last link that carries
   * both, so what moves them together costs nothing. A pair for which nobody states a distance
   * has no entry.
   *
   * A pair that keeps its gap has one entry for its whole time, with a distance that it never
   * falls below. One that does not has an entry for each time in which it is too near, whose
   * begin and end are known within the time of the staging's tolerance. A time that no proof
   * covers is `untested` and says why.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * Implemented in `src/internal/clearance-measuring/measureClearances.ts` calling `preparePairTable`, `prepareEarlier`, `boundApartLinks`, `placeUnits`, `provePlaced`, and `joinMeasured`. General across all rigs and clearance/inside laws, skipping unrequested and `later` bodies and delegating continuous clearance proof to `@automovie/physics` (`AutoMoviePhysicsClearanceProof` / `AutoMoviePhysicsClearance`).
   *
   * Gap: HEAD has no full green Engine CI run (`52459461403` at `98ac3431c2c5d71b387e19444ea44a2d1f9e0115` is red) and `measurePairs` performs redundant recall passes and lacks work-count guards. Owner: Kinematics (`clearance-measuring`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Checklist over `measureClearances.ts` and `provePlaced.ts`:
   * - Demand and early exits | used | Skips intervals with `own.size === 0`, omits pairs with `later` bodies or no stated clearance law, and skips `boundApartLinks` and `provePlaced` when recalled proofs or box bounds clear all pairs (`AutoMovieKinematicsClearanceMeasuring.test.ts#bodies that are not looked at, or whose movement comes later, are left out`, `#a pair of which neither link has moved keeps its answer, and another one is measured again`).
   * - Staging, shared results and proofs | unresolved | Counterexample: `measureClearances.ts` lines 167-277 run up to three separate recall scans (`props.last` + `props.lastSearch` before `boundApartLinks`, then `[props.last, props.lastSearch]` again after `boundApartLinks`), rebuilding `nearSet` and calling `pairSearch(...)` / `samePairSearch(...)` redundantly on misses. Owner: Kinematics (`clearance-measuring`). Repair: unify `last`/`lastSearch` recall indexing into one pass before/after broadphase without rebuilding `nearSet`/`pairSearch` twice.
   * - Independent groups | used | Partitions proofs by slack (`bySlack`) and continuity `borders` in `provePlaced.ts`, and evaluates links in their lowest common carrier frame so shared carrier motion costs nothing; batches pending knot checks across pairs at each knot with one shared placement.
   * - Cancellation and backpressure | inapplicable | Synchronous compile-time clearance pass bounded by `mostPoses(interval, time)`.
   * - Declared motion, closed forms, solving unknowns, simulation | used | Uses closed-form AABB separation (`boundApartLinks`) as cheap broadphase witness before continuous Physics clearance proof; runs zero iterative pose solves or physics simulation.
   * - Pruning, active traversal, stable order | used | Uses candidate adjacency (`candidates?.()`) and monotone `seen`/`ownSeen` index cursors to avoid scanning non-moving pairs; preserves deterministic pair order and remapped finding indices.
   * - Packing, symmetry, repetition, shared topology, selective detail, flat expressions, copy avoidance | unresolved | Allocates per-interval `apartLinks` maps, `nearSet` sets, and `IPairProof` objects; mesh packing/symmetry/shared topology/selective detail are delegated to `@automovie/physics`. Owner: Kinematics (`clearance-measuring`).
   * - Simplify inner calculations (algebra, recurrences, analytic derivatives, feasible ranges, bounded search, root isolation, linear programming, block solves, shared factors, stopping at tolerance) | used | Delegates interval root/breach isolation and outward-rounded conservative bounds to `@automovie/physics` with `resolution: staging.staging.tolerance.time` and `slack`, stopping at declared tolerances; linear programming and block solves are inapplicable.
   * - Bound approximation error (direct extrema, adaptive subdivision, interpolation, polynomial/rational fits, least squares, minimax, fitted bounds, discontinuities, exact fallback) | used | Cuts intervals at all `breaks` (jumps/discontinuities), checks both sides of each cut, strictly requires `least > 0 && least > law.gap` for box clearance (`AutoMovieKinematicsClearanceMeasuring.test.ts#never clears overlapping spheres when allowed depth makes law.gap negative`), and checks interior knots inside breach brackets (`provePlaced.ts` lines 155-230); function fits are inapplicable.
   * - Final error check | used | Distinguishes `clear`, breach spans with worst instant/distance within `tolerance.time`, and `untested`/`undecided` spans with typed reason; re-measures rather than clamping when a cached breach excludes the old minimum (`AutoMovieKinematicsClearanceMeasuring.test.ts#re-measures instead of clamping worst when a cached breach subinterval excludes the old minimum`).
   * - Reuse (primitives, indexes, prepared readers, owners/keys/lifetimes/invalidation/release, incremental edits/undo, no global caches) | used | Reuses caller-owned `ground`, `prepared`, `last`, and `lastSearch` with `solidCache` local to one call; zero module-level cache or `WeakMap`.
   * - Work counts and controls (cold/reads/edits/fallback/release, calls, distinct inputs, iterations, allocations, copies, peak/retained bytes, N vs 2N, memory layout, instancing, GPU) | unresolved | `AutoMovieKinematicsClearanceMeasuring.test.ts` checks qualitative reuse and exclusion, but lacks deterministic work-count guards bounding `boundApartLinks` / `provePlaced` pose counts, N vs 2N pair scaling, and allocations vs an unoptimized control without broadphase/recall; instancing and GPU are inapplicable. Owner: Kinematics (`clearance-measuring`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Compile-time clearance audit reusing `prepared` solids, optional shared `ground`, and prior `last`/`lastSearch` proofs without global caches so playback reads perform zero clearance proofs. Unsatisfied because `measurePairs` repeats recall/search construction up to three times across `last`/`lastSearch`, lacks work-count guards vs unoptimized controls, and HEAD has no full green Engine CI run. Owner: Kinematics (`clearance-measuring`).
   *
   * - satisfied: false
   */
  export function measure(
    props: IProps,
  ): IAutoMovieStagingResult<IMeasurements, IMeasurements> {
    return measureClearances(props);
  }

  /**
   * Prepare only the laws and observation schedule used in a way search.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * Implemented in `src/internal/clearance-measuring/prepareReader.ts`. Builds a movement-scoped `IReader` (or `"stages"`-only subset) over `table` from rig and staging declarations without subject knowledge, delegating solid geometry to `@automovie/physics` and link travel to `AutoMovieKinematicsLinkTravel.prepare`.
   *
   * Gap: full reader defers per-slice link-travel preparation to first `IReader.at` call via `once()`, and HEAD has no full green Engine CI run (`52459461403` at `98ac3431c2c5d71b387e19444ea44a2d1f9e0115` is red). Owner: Kinematics (`clearance-measuring`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Checklist over `prepareReader.ts`:
   * - Demand and early exits | used | `need === "stages"` returns `{ during, seconds }` immediately without allocating `ranked`, `mayMove`, `pieceEdges`, or `slices` (`AutoMovieKinematicsClearanceMeasuring.test.ts#a stage schedule needs no link travel and unchanged pieces share one placement`).
   * - Staging and prepared readers | unresolved | Counterexample: `prepareReader.ts` lines 75-156 wrap slice travel preparation inside lazy `once()` closures invoked on the first `at()` read, shifting preparation and `O(P)` `pieces.filter` work into query time instead of completing demanded preparation upfront or documenting explicit demand partitioning. Owner: Kinematics (`clearance-measuring`).
   * - Independent groups, shared results and proofs | used | Shares caller-supplied `movement.ground` across movements, deduplicates identical adjacent slices via `samePieces`, and caches per-curve reversal roots in `turnsCache`.
   * - Cancellation, backpressure, solving unknowns, simulation, packing, symmetry, repetition, shared topology, selective detail, flat expressions, inner calculation simplifications, approximation methods | inapplicable | Reader preparation constructing sorted `pieceEdges`, `slices`, and `table`; delegates curve and solid math to `AutoMovieKinematicsLinkTravel` and `@automovie/physics`.
   * - Pruning, active traversal, stable order | used | Binary-searches `pieceEdges` per `table.times` interval to avoid scanning unrelated piece boundaries while preserving chronological slice order.
   * - Copy avoidance | unresolved | Builds `pieceEdgeSet`, spreads to sorted array, and slices `sorted.slice(1)` per `table.times` entry; each uncached slice allocates a filtered `overlap` piece array. Owner: Kinematics (`clearance-measuring`).
   * - Final error check | used | Preserves isolated instants and both sides of piece cuts (`AutoMovieKinematicsClearanceMeasuring.test.ts#the side of a cubic jump is independent of a piece boundary at the same second`, `#reports missing travel with the surviving pairs on slices and at an isolated instant`).
   * - Reuse (owners, keys, lifetimes, invalidation, no global caches) | used | Reader-owned closure with zero global cache or `WeakMap`; caller owns reader lifetime.
   * - Work counts and controls (cold/reads/edits/fallback/release, calls, allocations, copies, peak/retained bytes, N vs 2N, memory layout, instancing, GPU) | unresolved | No work-count guard bounds cold preparation, N vs 2N piece/slice scaling, or first-read vs repeated-read cost against an unoptimized control; instancing and GPU are inapplicable. Owner: Kinematics (`clearance-measuring`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Constructs a movement-scoped clearance reader reusing `prepared` solids and optional `ground` without global caches. Unsatisfied because full-reader `at()` still triggers lazy `once()` slice preparation on first read, `during()` re-builds pair lists per call, work-count guards are missing, and HEAD has no full green Engine CI run. Owner: Kinematics (`clearance-measuring`).
   *
   * - satisfied: false
   */
  export function read(
    props: IMovement,
    need: "stages",
  ): Pick<IReader, "during" | "seconds">;
  /**
   * Prepare to tell which pairs count in a movement, at any second and over any time.
   *
   * The table of gaps is made once here, so whoever asks for many seconds of one movement keeps
   * the reader.
   */
  export function read(props: IMovement): IReader;
  export function read(
    props: IMovement,
    need?: "stages",
  ): IReader | Pick<IReader, "during" | "seconds"> {
    return prepareReader(props, need);
  }
}
