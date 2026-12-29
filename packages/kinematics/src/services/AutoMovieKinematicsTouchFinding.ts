import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import type { IFoundTouch as FoundTouch } from "../internal/contact-resting/IFoundTouch";
import { TOUCHES_OF_BODY } from "../internal/contact-resting/TOUCHES_OF_BODY";
import { countTouches } from "../internal/contact-resting/countTouches";
import { findTouches } from "../internal/contact-resting/findTouches";
import { keepTouches } from "../internal/contact-resting/keepTouches";
import { layTouches } from "../internal/contact-resting/layTouches";
import { withoutTouches } from "../internal/contact-resting/withoutTouches";
import type { ILeg } from "../internal/leg-solving/ILeg";
import type { ILegRead } from "../internal/leg-solving/ILegRead";
import type { IPassState } from "../internal/leg-solving/IPassState";
import type { IPasses } from "../internal/leg-solving/IPasses";
import type { ITimed } from "../internal/leg-solving/ITimed";
import type { AutoMovieKinematicsClearanceMeasuring } from "./AutoMovieKinematicsClearanceMeasuring";

/** Find touches that nobody declared, and lay them into a staging. */
export namespace AutoMovieKinematicsTouchFinding {
  /** A touch that a played movement has shown, in names that hold in every reading of its staging. */
  export type IFoundTouch = FoundTouch;

  /**
   * Find the touches of bodies that a played movement shows and that nothing foresaw.
   *
   * Two bodies that a law lets touch meet where their ways cross, or where a goal brings one to the
   * other. What they do from then on changes everything behind it, so the movement is played again with
   * the touch. For the same reason each body gets one new touch in a round, the earliest, and what its
   * bodies touch behind that is found anew.
   *
   * Each touch gets one round. When the movement of that round does not come to it any more, or comes to
   * it elsewhere, it stays where it was laid and is told. Whatever lies behind it is played with it, so
   * that is still found.
   *
   * Solid bodies touch only with a speed. Without one they lie on each other, and who bears whom is a
   * matter of relations. Two that stick need no speed, also when they touch from the begin on.
   *
   * A pair that a relation joins is not looked at, and neither is one of which a run of loose things
   * moves a side. That run has met it.
   *
   * @param timed The staging that was played.
   * @param props.pieces Its movement.
   * @param props.measured The distances that were measured in it.
   * @param props.touches The touches with which it was played.
   * @param props.counts The rounds that were done, by `touchKey` for those of touches.
   * @param props.begin The second at which its leg begins. What lies before that is finished.
   * @param props.ends Tells for each body the second up to which its movement is played.
   * @param props.write Writes the movement, or gives `null` when that fails.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * Implemented in `src/internal/contact-resting/findTouches.ts` calling `partTouches`, `prepareTouchPairs`, `prepareGapReader`, `findFirstTouch`, `stayOutside`, and `strikesOf`. Discovers undeclared contact crossings, arrivals, and sticking contacts for any rig from clearance measurements and meeting laws without subject logic or `@automovie/human`.
   *
   * Gap: HEAD has no full green Engine CI run (`52459461403` at `98ac3431c2c5d71b387e19444ea44a2d1f9e0115` is red), and `findTouches` has unindexed `measured` / `pieces` scans and unconditional `prepareGapReader` setup. Owner: Kinematics (`contact-resting`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Checklist over `findTouches.ts`:
   * - Demand and early exits | unresolved | Exits early when `laws.size === 0` (no meeting laws) and lazily calls `props.write()` / `props.ends()` only when needed, but unconditionally invokes `prepareGapReader(timed, pieces)` (`line 119`) even when no candidate crossings, arrivals, or sticking pairs exist. Owner: Kinematics (`contact-resting`).
   * - Staging, shared results and proofs | used | Caches per-pair curve cuts in `turns: Map<number, readonly number[]>`, indexes `known` touches via `prepareTouchPairs`, and caches `props.write()` in `cachedMotion`.
   * - Pruning, active traversal, copy avoidance | unresolved | Counterexample: `overlapsOf(touch)` (`lines 166-173`) linearly scans the full `measured` array per touch (`O(T * M)` instead of indexing by pair once), and `cutsOf(a, b)` (`lines 154-162`) filters all `pieces` (`O(P)`) per pair and spreads/sorts `readerCuts(...)`. Owner: Kinematics (`contact-resting`).
   * - Independent groups, cancellation, backpressure, solving unknowns, simulation, packing, symmetry, repetition, shared topology, selective detail, flat expressions | inapplicable | Event discovery over played curves and clearance breaches; enforces at most one earliest fresh touch per body per round in deterministic `(second, meeting)` order.
   * - Declared motion, closed forms, inner calculation simplifications, approximation methods | used | Brackets first contact (`findFirstTouch`) on curve/cut intervals using `@automovie/physics` clearance queries within `staging.tolerance.time` without physics simulation.
   * - Final error check | used | Distinguishes missed, moved, and fresh touches and preserves zero-speed sign normalization (`speed === 0 ? 0 : speed`) (`AutoMovieKinematicsTouchFinding.test.ts#count, keep, drop, lay, and find behave deterministically across unrelated stagings and time scales`).
   * - Reuse (no global caches) | used | Stateless per call with local memoization maps (`turns`, `cachedMotion`); zero module-level cache or `WeakMap`.
   * - Work counts and controls (cold/reads/edits/fallback/release, calls, allocations, copies, peak/retained bytes, N vs 2N, memory layout, instancing, GPU) | unresolved | No work-count guard in `AutoMovieKinematicsTouchFinding.test.ts` proves zero `write()`/`ends()`/`prepareGapReader` work on `laws.size === 0` or bounds N vs 2N pair/measurement scaling; instancing and GPU are inapplicable. Owner: Kinematics (`contact-resting`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Compile-time contact-discovery pass with no global caches and zero playback work. Unsatisfied because `prepareGapReader` runs before checking candidates, `overlapsOf`/`cutsOf` do linear scans per pair, work-count guards are missing, and HEAD has no full green Engine CI run. Owner: Kinematics (`contact-resting`).
   *
   * - satisfied: false
   */
  export function find(timed: ITimed, props: {
    readonly pieces: readonly IAutoMovieResolvedPieces[];
    readonly measured: readonly AutoMovieKinematicsClearanceMeasuring.IMeasured[];
    readonly touches: readonly IFoundTouch[];
    readonly counts: ReadonlyMap<string, number>;
    readonly begin: number;
    readonly ends: () => Float64Array;
    readonly write: () => IAutoMovieStagedMotion | null;
  }): ReturnType<typeof findTouches> {
    return findTouches(timed, props);
  }

  /**
   * Write the touches that were found into the reading of a staging, before its seconds are set.
   *
   * A touch that has happened before the leg has passed with its second, like every moment before it.
   *
   * @returns Without touches the same reading.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * Implemented in `src/internal/contact-resting/layTouches.ts`. Injects discovered `touches` into a resolved staging reading and updates `passes.findReads` without subject-specific branches.
   *
   * Gap: HEAD has no full green Engine CI run (`52459461403` at `98ac3431c2c5d71b387e19444ea44a2d1f9e0115` is red) and lacks work-count controls proving zero work on empty `touches`. Owner: Kinematics (`contact-resting`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Checklist over `layTouches.ts`:
   * - Demand and early exits | used | Returns the input reading unchanged when `touches.length === 0`, avoiding statement/moment rebuild and `findReads`.
   * - Staging, independent groups, shared results and proofs, cancellation, backpressure, declared motion, closed forms, solving unknowns, simulation, packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, copy avoidance, inner calculation simplifications, approximation methods | inapplicable | Pure structural staging rewrite appending touch moments and statements in deterministic order.
   * - Final error check | used | Deterministic staging rewrite tested across unrelated stagings in `AutoMovieKinematicsTouchFinding.test.ts#count, keep, drop, lay, and find behave deterministically across unrelated stagings and time scales`.
   * - Reuse (no global caches) | used | Stateless pure transform returning original reference when `touches.length === 0`; zero global caches or `WeakMap`.
   * - Work counts and controls (cold/reads/edits/fallback/release, calls, allocations, copies, peak/retained bytes, N vs 2N, memory layout, instancing, GPU) | unresolved | No work-count guard verifies zero `findReads` calls on empty `touches` vs demanded execution when touches are present, nor N vs 2N scaling; instancing and GPU are inapplicable. Owner: Kinematics (`contact-resting`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Pre-scheduling compile-time rewrite preserving input identity when no touches exist and holding zero global caches. Unsatisfied because work-count controls are absent and HEAD has no full green Engine CI run. Owner: Kinematics (`contact-resting`).
   *
   * - satisfied: false
   */
  export function lay(props: ILegRead & {
    readonly passes: Pick<IPasses, "findReads">;
    readonly leg: ILeg;
    readonly touches: readonly IFoundTouch[];
  }): ReturnType<typeof layTouches> {
    return layTouches(props);
  }

  /**
   * Leave out the touches that a movement at other seconds has to show anew.
   *
   * Up to the first moment that has moved, everything is as it was. A touch behind it that hangs on no
   * moment can lie elsewhere now, and so can the second at which a pull parts two bodies.
   *
   * @param props.before The seconds of the moments at which the touches were found.
   * @param props.after The seconds of now. Those behind the first `count` ones belong to touches.
   * @param props.tolerance Seconds by which a moment may move.
   * @returns The same list when nothing goes.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * Implemented in `src/internal/contact-resting/keepTouches.ts`. Invalidates only touches strictly after the earliest shifted moment (`|old - now| > tolerance`) and reopens affected release times (`until`) generically across all stagings.
   *
   * Gap: HEAD has no full green Engine CI run (`52459461403` at `98ac3431c2c5d71b387e19444ea44a2d1f9e0115` is red) and lacks N vs 2N work-count controls. Owner: Kinematics (`contact-resting`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Checklist over `keepTouches.ts`:
   * - Demand, early exits and copy avoidance | used | Returns `touches` by reference immediately when `before === after`, `touches.length === 0`, `first === Infinity`, or no touch entry changed (`kept.every(...)`).
   * - Staging, independent groups, shared results and proofs, cancellation, backpressure, declared motion, closed forms, solving unknowns, simulation, packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, inner calculation simplifications, approximation methods | inapplicable | Single `O(count + touches.length)` linear scan comparing `Float64Array` timestamps against `tolerance` in stable order.
   * - Final error check | used | Preserves earlier contacts in order and reopens later releases (`AutoMovieKinematicsTouchFinding.test.ts#a moved moment keeps the preceding contacts in order and reopens their later releases`).
   * - Reuse (no global caches) | used | Stateless pure filter preserving reference identity on no-op invalidation; zero global caches or `WeakMap`.
   * - Work counts and controls (cold/reads/edits/fallback/release, calls, allocations, copies, peak/retained bytes, N vs 2N, memory layout, instancing, GPU) | unresolved | No work-count guard verifies zero array copy on `before === after` or N vs 2N scaling; instancing and GPU are inapplicable. Owner: Kinematics (`contact-resting`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Selective compile-time invalidation filter preserving unchanged touches by reference with zero global caches. Unsatisfied because work-count controls are absent and HEAD has no full green Engine CI run. Owner: Kinematics (`contact-resting`).
   *
   * - satisfied: false
   */
  export function keep(props: {
    readonly touches: readonly IFoundTouch[];
    readonly before: Float64Array;
    readonly after: Float64Array;
    readonly count: number;
    readonly tolerance: number;
  }): readonly IFoundTouch[] {
    return keepTouches(props);
  }

  /**
   * Count one round for each touch, or give it back to one that is found anew.
   *
   * A touch of a leg before had its round there, so nothing falls below zero for it.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * Implemented in `src/internal/contact-resting/countTouches.ts`. Updates per-touch round counts clamped at zero by `touchKey` generically across all rigs without subject knowledge.
   *
   * Gap: HEAD has no full green Engine CI run (`52459461403` at `98ac3431c2c5d71b387e19444ea44a2d1f9e0115` is red) and lacks work-count controls. Owner: Kinematics (`contact-resting`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Checklist over `countTouches.ts`:
   * - Demand, early exits and copy avoidance | used | Returns `counts` unchanged when `touches.length === 0`; performs one `O(touches.length)` `Map` update clamping counts at 0.
   * - Staging, independent groups, shared results and proofs, cancellation, backpressure, declared motion, closed forms, solving unknowns, simulation, packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, inner calculation simplifications, approximation methods | inapplicable | Pure `Map<string, number>` counter update bounding touch rounds.
   * - Final error check | used | Tested in `AutoMovieKinematicsTouchFinding.test.ts#count, keep, drop, lay, and find behave deterministically across unrelated stagings and time scales`.
   * - Reuse (no global caches) | used | Stateless pure helper with zero global caches or `WeakMap`.
   * - Work counts and controls (cold/reads/edits/fallback/release, calls, allocations, copies, peak/retained bytes, N vs 2N, memory layout, instancing, GPU) | unresolved | No work-count guard verifies zero copy on empty `touches` or N vs 2N scaling; instancing and GPU are inapplicable. Owner: Kinematics (`contact-resting`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Stateless compile-time round-counter update with zero global caches and zero playback work. Unsatisfied because HEAD has no full green Engine CI run (`52459461403` is red). Owner: Kinematics (`contact-resting`).
   *
   * - satisfied: false
   */
  export function count(
    counts: ReadonlyMap<string, number>,
    touches: readonly Pick<IFoundTouch, "meeting" | "a" | "b">[],
    by: 1 | -1,
  ): ReadonlyMap<string, number> {
    return countTouches(counts, touches, by);
  }

  /**
   * What the rounds have found, without what speaks of the statements and the moments that touches
   * have added.
   *
   * Other touches give these numbers another meaning. What is missing then is found again. The rounds
   * stay counted, so changing touches never give them more.
   *
   * @param staging The reading without touches.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * Implemented in `src/internal/contact-resting/withoutTouches.ts`. Strips pass-state entries referencing touch-added moments or statements while preserving round counts and base-staging state generically across any staging.
   *
   * Gap: HEAD has no full green Engine CI run (`52459461403` at `98ac3431c2c5d71b387e19444ea44a2d1f9e0115` is red) and lacks work-count controls. Owner: Kinematics (`contact-resting`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Checklist over `withoutTouches.ts`:
   * - Demand and early exits | used | Filters `durations`, `limits`, `wanted` strictly against base `staging.moments.length` / `staging.statements.length` in one linear pass without recomputing timings or poses.
   * - Staging, independent groups, shared results and proofs, cancellation, backpressure, declared motion, closed forms, solving unknowns, simulation, packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, copy avoidance, inner calculation simplifications, approximation methods | inapplicable | Pure index-bound filter over `IPassState` preserving entry order and round counts.
   * - Final error check | used | Deterministic filtering verified in `AutoMovieKinematicsTouchFinding.test.ts#count, keep, drop, lay, and find behave deterministically across unrelated stagings and time scales`.
   * - Reuse (no global caches) | used | Stateless pure filter with zero global caches or `WeakMap`.
   * - Work counts and controls (cold/reads/edits/fallback/release, calls, allocations, copies, peak/retained bytes, N vs 2N, memory layout, instancing, GPU) | unresolved | No work-count guard checks N vs 2N scaling or zero-copy identity when no touch entries exist; instancing and GPU are inapplicable. Owner: Kinematics (`contact-resting`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Stateless compile-time state sanitizer with zero global caches and zero playback work. Unsatisfied because HEAD has no full green Engine CI run (`52459461403` is red). Owner: Kinematics (`contact-resting`).
   *
   * - satisfied: false
   */
  export function drop(
    state: IPassState,
    staging: Pick<IAutoMovieResolvedStaging, "moments" | "statements">,
  ): IPassState {
    return withoutTouches(state, staging);
  }

  /**
   * Rounds with other touches for each body of the staging. Each touch gets one round and a round adds one
   * touch to a body at most, so a body may touch so often in one leg. A bounce that never ends stops there,
   * and what follows is told.
   */
  export const ROUNDS_OF_BODY: number = TOUCHES_OF_BODY;
}
