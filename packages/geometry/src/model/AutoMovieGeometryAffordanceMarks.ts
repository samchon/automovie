import type {
  IAutoMovieMark,
  IAutoMovieMarkAffordances,
  IAutoMovieModelPlace,
} from "@automovie/interface";

import { AFFORDANCE_MARK_COLORS } from "../internal/affordance-marks/AFFORDANCE_MARK_COLORS";
import { markAffordances } from "../internal/affordance-marks/markAffordances";

/** Shows a model's joints and sites on an inspection picture. */
export namespace AutoMovieGeometryAffordanceMarks {
  /**
   * The marks of joints and sites.
   *
   * Each gives an arrow from its frame's origin along `+Y`, the way out of the
   * contact, and an outline of its extent: the whole run of a joint that slides along
   * the plane of its contact, the arm of one that turns without end, and else the
   * surface at which it touches.
   *
   * A mark's path is `<path>/affordance/<id>` and its kind
   * `affordance/<kind>`, or `affordance/site` without one, so a request can
   * select by model, by site or by kind. Its label names the joint as its author does.
   *
   * @returns One or two marks per joint or site, in world coordinates.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * `src/internal/affordance-marks/markAffordances.ts` builds headless inspection arrow and outline marks for any model affordance list and rigid placement without subject-specific rules. Full engine CI run 52459461403 on `98ac3431c2c5` was red overall (3 Kinematics failures). Owner: Geometry implementation. Repair: resolve allocation/scale gaps below and confirm on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Implementation: `src/internal/affordance-marks/markAffordances.ts` -> `outlineAffordance`. Tests: `src/internal/affordance-marks/markAffordances.test.ts` (calls `AutoMovieGeometryAffordanceMarks.of`).
   * - Demand, early exits, staging | used | Computes box diagonal `arrow` once per call and emits outline marks only when `outlineAffordance(affordance)` is non-null.
   * - Independent groups, shared results and proofs, cancellation and backpressure | inapplicable | Single synchronous linear pass over affordances.
   * - Declared motion, closed forms, solving remaining unknowns before simulation | used | Closed-form rigid transform composition (`compose`, `rotateVector`, `preparePoint`) with no simulation.
   * - Packing, symmetry, repetition, shared topology, selective detail, pruning, active traversal, flat expressions, copy avoidance, stable order | unresolved | Allocates a fresh `preparePoint` closure per affordance plus `.map(...).flatMap(flatten)` creating intermediate `IAutoMovieVector3[]` and `[x, y, z]` arrays per outline corner instead of writing flat coordinates directly into one `number[]`; also calls `compose(placement, affordance.frame)` without pre-extracting `placement`'s rotation once when `placement` is defined. Preserves declared affordance order. Owner: Geometry implementation. Repair: pre-prepare `placement` once and write outline corner coordinates directly into a flat array without per-corner temporary arrays.
   * - Simplify inner calculations, bound approximation error, check final errors once | unresolved | Hardcoded `ARROW_SHARE = 0.2` is an inspection visual scale without extreme-scale overflow checks on `bounds.max - bounds.min`. Recurrences, analytic derivatives, feasible ranges, bounded search, root isolation, linear programming, block solves, approximation fits | inapplicable | Direct vector/frame arithmetic. Owner: Geometry implementation. Repair: test extreme-scale bounds and non-finite inputs.
   * - Reuse (shared primitives, indexes, tables, prepared readers, invalidation, release, no global caches) | used | Stateless pure function with no module cache or `WeakMap`.
   * - Count (cold setup, repeated reads, edits, fallback, release, N vs 2N, allocations, copies, peak/retained bytes, memory layout, instancing, GPU) | unresolved | No N vs 2N affordance-count or allocation guard against an unoptimized control exists. Instancing and GPU | inapplicable | CPU mark generation. Owner: Geometry implementation. Repair: add N vs 2N work/allocation guard.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Stateless mark builder retaining no spatial index or global cache; unaffected by mass or material edits and recomputes only when affordances, bounds, or placement change. Unverified on green CI. Owner: Geometry implementation. Repair: verify under green CI.
   *
   * - satisfied: false
   */
  export function of(
    props: IAutoMovieMarkAffordances.IProps,
  ): IAutoMovieMark[] {
    return markAffordances(props);
  }

  /**
   * The sRGB colour, as `0xrrggbb`, of the marks of a kind.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * Reads `AFFORDANCE_MARK_COLORS[kind ?? "site"]` in `src/model/AutoMovieGeometryAffordanceMarks.ts:34` for generic joint/site kinds without subject-specific rules. Unverified on green CI (run 52459461403 red overall). Owner: Geometry implementation. Repair: verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Implementation: `src/model/AutoMovieGeometryAffordanceMarks.ts:34`, `src/internal/affordance-marks/AFFORDANCE_MARK_COLORS.ts`. Tests: `src/internal/affordance-marks/markAffordances.test.ts` (calls `AutoMovieGeometryAffordanceMarks.color`).
   * - Demand, early exits, closed forms, copy avoidance, reuse | used | O(1) constant table lookup with zero allocation and zero global mutable state.
   * - Staging, independent groups, cancellation, solving, simulation, representation, simplify, approximation, final errors, instancing, GPU | inapplicable | Constant sRGB palette lookup.
   * - Count | unresolved | Trivial O(1) lookup, but full engine CI run 52459461403 was red overall. Owner: Geometry implementation. Repair: verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Stateless constant table lookup with no mutable state or prepared query; invariant to appearance, geometry, and mass edits. Unverified on green CI. Owner: Geometry implementation. Repair: verify on green CI.
   *
   * - satisfied: false
   */
  export function color(kind: IAutoMovieModelPlace["kind"]): number {
    return AFFORDANCE_MARK_COLORS[kind ?? "site"];
  }
}
