import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { ILegRead } from "../internal/leg-solving/ILegRead";
import type { IPasses } from "../internal/leg-solving/IPasses";
import type { IWay as Way } from "../internal/way-playing/IWay";
import { layWays } from "../internal/way-playing/layWays";

/** Lay the ways that the paths of a staging state. */
export namespace AutoMovieKinematicsWayLaying {
  /** A declared path between the moment at which it is laid and the one at which it is played. */
  export type IWay = Way;

  /**
   * Lay every declared path in space and find its least seconds.
   *
   * A course of two points and more begins at the first of them. One that states a single
   * place, or a route, begins where the body's start puts its frame. A way whose points
   * alone decide its pace is laid over time, once their moments have seconds, so its thing
   * does not halt at them.
   *
   * Where the limits of the rig cannot be followed along a way, or leave it no time, that is told
   * and the way takes the time that it is given. A speed that is stated at an end bounds the time
   * from above without any limit too.
   *
   * A course that cannot be followed as it is stated has the nearest way beside its finding, and that
   * one is laid. One that leaves no way at all costs its own statement alone: every other way stands beside
   * its finding.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * Implemented in `src/internal/way-playing/layWays.ts`. Iterates declared spatial paths in statement order for any rig without subject knowledge, isolating failed path statements to their own entries while laying all surviving paths through `passes.layWay` and `passes.timeWay`.
   *
   * Gap: HEAD has no full green Engine CI run (`52459461403` at `98ac3431c2c5d71b387e19444ea44a2d1f9e0115` is red) and lacks work-count guards. Owner: Kinematics (`way-playing`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Checklist over `layWays.ts`:
   * - Demand and early exits | used | Skips non-path and rate-only statements immediately; returns `open` without calling `passes.layWay`/`limitWay`/`timeWay` when a keyed-points path has all interior moments (`all === true`); skips `timeWay` when `pace.type !== "fastest"` and no track is limited.
   * - Staging and shared results/proofs | used | Shares `sharedStarts`, lazy `preparedOrder` (`clockWay.prepare`), and lazy `rigWeights` across all path statements in one call so repeated start/order/weight preparation is avoided.
   * - Independent groups, cancellation, backpressure, solving unknowns, simulation, packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, inner calculation simplifications, approximation methods | inapplicable | Per-statement staging pass delegating path geometry and timing to `AutoMovieKinematicsPathLaying.lay` and `AutoMovieKinematicsPathTiming.time` in declaration order.
   * - Copy avoidance | unresolved | Allocates a wrapped `{ ...props.passes, startsOf, tell }` object per path statement and copies sliced point/moment arrays (`whole.points.slice(1)`, `stated.slice(0, -1)`). Owner: Kinematics (`way-playing`).
   * - Final error check | used | Attaches statement-located findings via `placeFinding` and preserves surviving ways (`AutoMovieKinematicsWayLaying.test.ts#finds an attitude at the start of a spatial way and reports only an unpaired key`, `#lays point and route paths and computes shapes across unrelated rigs, scales, and orientations`).
   * - Reuse (owners, keys, lifetimes, invalidation, no global caches) | used | Calls caller-bound `passes.layWay`/`passes.timeWay` keyed by `unitOf(staging, statement)` for session-level edit reuse; zero module-level cache or `WeakMap`.
   * - Work counts and controls (cold/reads/edits/fallback/release, calls, allocations, copies, peak/retained bytes, N vs 2N, memory layout, instancing, GPU) | unresolved | No work-count guard in `AutoMovieKinematicsWayLaying.test.ts` proves zero `layWay`/`timeWay` calls for `all` keyed paths or unlimited non-fastest paths vs demanded controls, nor N vs 2N path scaling; instancing and GPU are inapplicable. Owner: Kinematics (`way-playing`).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Pre-lays spatial paths and shortest durations once per leg through keyed `passes.layWay`/`passes.timeWay` callbacks without global caches. Unsatisfied because work-count controls proving early-skip and `preparedOrder`/`rigWeights` sharing are missing and HEAD has no full green Engine CI run. Owner: Kinematics (`way-playing`).
   *
   * - satisfied: false
   */
  export function lay(
    props: ILegRead & { readonly passes: IPasses },
  ): IAutoMovieStagingResult<readonly IWay[], readonly IWay[]> {
    return layWays(props);
  }
}
