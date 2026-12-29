import type { drawPartForm } from "../internal/part-model/drawPartForm";

/**
 * Optional per-request visual detail overrides for realizing a compiled part-model's
 * appearance without recomputing or mutating its physical, mass or kinematic tables.
 */
export interface IAutoMovieGeometryPartAppearanceOptions {
  /**
   * Optional root detail override applied to every occurrence unless overridden more
   * specifically by `detailByOccurrence`.
   */
  readonly detail?: "low" | "high";

  /**
   * Optional per-occurrence detail overrides keyed by `JSON.stringify(occurrence.path)`.
   */
  readonly detailByOccurrence?: Readonly<Record<string, "low" | "high">>;

  /**
   * Supply the mesh of one bound drawing that reads no part under it, for a caller that
   * keeps such meshes. It answers as `AutoMovieGeometryModel.drawForm` does, and its answer
   * is only read. Absent, the mesh is drawn here.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * Caller-supplied display-mesh lookup hook on `IAutoMovieGeometryPartAppearanceOptions` consumed by `realizePartAppearance` (`src/internal/part-model/realizePartAppearance.ts:231`), delegating cross-request display mesh caching to the compiler without subject rules. Unverified at HEAD (`a1d017bdfc6`) on green CI. Owner: Geometry implementation. Repair: verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Consumer: `realizePartAppearance`.
   * - Demand, early exits, reuse | used | Invoked only for `"high"` detail occurrences on cache miss of call-local `drawingMeshCache` keyed by `prepareFormIdentity`.
   * - Staging, independent groups, shared results, cancellation, declared motion, closed forms, solving, simulation, representation, simplify, approximation, final errors, count, instancing, GPU | inapplicable | Caller mesh-store hook verified through `realizePartAppearance.test.ts` (HEAD unverified on green CI).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Delegates cross-request display mesh reuse to the caller/compiler with zero Geometry global cache, never touching physical rigs or mass. Unverified at HEAD (`a1d017bdfc6`) on green CI. Owner: Geometry implementation. Repair: verify on green CI.
   *
   * - satisfied: false
   */
  readonly drawingOf?: (
    form: Parameters<typeof drawPartForm>[0],
  ) => ReturnType<typeof drawPartForm>;

  /**
   * Suppress the cascading `"No part of the model ... is drawn."` finding when an
   * enclosing stage already reported why every drawn member was omitted (for example,
   * a refused whole-number count draw on a frame-only assembly).
   */
  readonly allowEmpty?: boolean;
}
