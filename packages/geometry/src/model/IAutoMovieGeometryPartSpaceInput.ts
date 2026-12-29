import type { IAutoMoviePartSpace, IAutoMoviePartUse } from "@automovie/interface";

import type { assemblePartModel } from "../internal/part-model/assemblePartModel";
import type { IAutoMovieGeometryPartCompiled } from "./IAutoMovieGeometryPartCompiled";
import type { IAutoMovieGeometryPartInput } from "./IAutoMovieGeometryPartInput";
import type { IAutoMovieGeometryPartSpaceCompiled } from "./IAutoMovieGeometryPartSpaceCompiled";

/**
 * Input to compile and resolve a reusable `IAutoMoviePartSpace` hierarchy, including
 * nested child spaces, wall opening installations and active staging replacements.
 */
export interface IAutoMovieGeometryPartSpaceInput {
  /** Root space declaration to resolve. */
  readonly space: IAutoMoviePartSpace;

  /** Optional prior compiled result enabling incremental reuse of unchanged child frames. */
  readonly previous?: IAutoMovieGeometryPartSpaceCompiled;

  /** Leave mass products to finishPartMass when only placement is needed. */
  readonly mass?: "omit";

  /**
   * Supply the settled assembly for this exact bound use and occurrence path,
   * including its relative findings. Return undefined to assemble with the
   * readers below when a dependency cannot be tracked independently.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * Caller-supplied assembly hook on `IAutoMovieGeometryPartSpaceInput` consumed by `resolvePartSpace`, keeping cross-request part-assembly caching in the compiler without subject rules. Unverified at HEAD (`a1d017bdfc6`) on green CI. Owner: Geometry implementation. Repair: verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Consumer: `resolvePartSpace` (`src/internal/part-model/resolvePartSpace.ts`).
   * - Demand, early exits, reuse | used | Called once per active non-replaced occurrence before falling back to inline `assemblePartModel`.
   * - Staging, independent groups, shared results, cancellation, declared motion, closed forms, solving, simulation, representation, simplify, approximation, final errors, count, instancing, GPU | inapplicable | Caller hook verified through `resolvePartSpace.test.ts` (HEAD unverified on green CI).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Delegates cross-request part assembly reuse to the caller/compiler with zero Geometry global cache. Unverified at HEAD (`a1d017bdfc6`) on green CI. Owner: Geometry implementation. Repair: verify on green CI.
   *
   * - satisfied: false
   */
  readonly assembleUse?: (
    root: IAutoMoviePartUse,
    path: readonly string[],
  ) => ReturnType<typeof assemblePartModel> | undefined;

  /**
   * Optional resolver turning a referenced `part-model` id into its `IAutoMoviePartUse`
   * declaration when `resolveCompiled` does not already supply a compiled record.
   */
  readonly resolve?: IAutoMovieGeometryPartInput["resolve"];

  /**
   * Read a compiled reference at an occurrence. The separate space path
   * distinguishes a slash in a name from a boundary between names.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * Caller-supplied compiled-reference hook on `IAutoMovieGeometryPartSpaceInput` consumed by `resolvePartSpace`, keeping session storage outside Geometry without subject rules. Unverified at HEAD (`a1d017bdfc6`) on green CI. Owner: Geometry implementation. Repair: verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Consumer: `resolvePartSpace`.
   * - Demand, early exits, reuse | used | Invoked only when `assembleUse` returns `undefined` for a referenced part model.
   * - Staging, independent groups, shared results, cancellation, declared motion, closed forms, solving, simulation, representation, simplify, approximation, final errors, count, instancing, GPU | inapplicable | Caller hook verified through `resolvePartSpace.test.ts` (HEAD unverified on green CI).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Delegates compiled-reference reuse to the caller/compiler with zero Geometry global cache. Unverified at HEAD (`a1d017bdfc6`) on green CI. Owner: Geometry implementation. Repair: verify on green CI.
   *
   * - satisfied: false
   */
  readonly resolveCompiled?: (
    id: string,
    occurrencePath: readonly string[],
    spacePath: readonly string[],
  ) => IAutoMovieGeometryPartCompiled | null;

  /**
   * Optional supplier of the bound use of one keyed copy, as an assembled part takes it.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * Caller-supplied keyed-copy callback on `IAutoMovieGeometryPartSpaceInput` consumed by `resolvePartSpace`, keeping per-copy binding outside Geometry without subject rules. Unverified at HEAD (`a1d017bdfc6`) on green CI. Owner: Geometry implementation. Repair: verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Consumer: `resolvePartSpace`.
   * - Demand, early exits | used | Invoked only for keyed repeated copies in active child spaces.
   * - Staging, independent groups, shared results, cancellation, declared motion, closed forms, solving, simulation, representation, simplify, approximation, final errors, reuse, count, instancing, GPU | inapplicable | Caller callback verified through `resolvePartSpace.test.ts` (HEAD unverified on green CI).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Stateless caller callback with no Geometry cache. Unverified at HEAD (`a1d017bdfc6`) on green CI. Owner: Geometry implementation. Repair: verify on green CI.
   *
   * - satisfied: false
   */
  readonly resolveCopy?: (
    occurrencePath: readonly string[],
    spacePath: readonly string[],
  ) => IAutoMoviePartUse | null;

  /** Optional supplier of the forms of one bound shape, as an assembled part takes it. */
  readonly formsOf?: IAutoMovieGeometryPartInput["formsOf"];

  /** Optional root quantity bindings inherited by nested part uses. */
  readonly bindings?: Readonly<Record<string, number>>;

  /** Optional unit declarations for `bindings`. */
  readonly units?: Readonly<Record<string, string>>;

  /** Optional root visual detail override (`"low"` by default). */
  readonly detail?: "low" | "high";

  /**
   * Optional supplier of the effective positive uniform scale for one scoped occurrence
   * or opening path when the caller pre-compiled and stripped `use.scale` on a reference
   * (`#8814`). Absent reads `use.scale` directly from the resolved space declaration.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * Caller-supplied uniform-scale lookup callback added in `a1d017bdfc6` (`#8814`) on `IAutoMovieGeometryPartSpaceInput`, consumed by `resolvePartSpace` without subject-specific rules. Unverified at HEAD (`a1d017bdfc6`) on green CI. Owner: Geometry implementation. Repair: verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Consumer: `resolvePartSpace` (`src/internal/part-model/resolvePartSpace.ts`).
   * - Demand, early exits | used | Invoked only when present to supply an occurrence's pre-stripped `#8814` positive uniform scale.
   * - Staging, independent groups, shared results, cancellation, declared motion, closed forms, solving, simulation, representation, simplify, approximation, final errors, reuse, count, instancing, GPU | inapplicable | Caller scale callback; added in `a1d017bdfc6` and unverified on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Stateless caller callback with no Geometry cache. Unverified at HEAD (`a1d017bdfc6`) on green CI. Owner: Geometry implementation. Repair: verify on green CI.
   *
   * - satisfied: false
   */
  readonly scaleOf?: (path: readonly string[]) => number | undefined;

  /**
   * Scoped occurrence paths currently replaced by active staged bodies (`IAutoMovieStagingBody.replaces.path`).
   * Replaced occurrences retain their routing identity while suppressing duplicate static
   * geometry, obstacles and lights in the compiled space.
   */
  readonly replacedPaths?: readonly (readonly string[])[];
}
