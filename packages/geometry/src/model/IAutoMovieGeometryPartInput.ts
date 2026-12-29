import type { IAutoMoviePartUse } from "@automovie/interface";

import type { modelForms } from "../internal/model-form/modelForms";
import type { IAutoMovieGeometryPartCompiled } from "./IAutoMovieGeometryPartCompiled";

/**
 * Pure geometry input for compiling a reusable part-model tree.
 *
 * Supplies an already-authored root part use, optional pure reference resolvers for nested
 * `"part-model"` references (either raw uses or precompiled immutable records for AC25 reuse),
 * optional enclosing detail intent and pre-evaluated named quantity bindings.
 */
export interface IAutoMovieGeometryPartInput {
  /** Stable identifier of the compiled model. */
  readonly id: string;

  /** Root part occurrence to assemble. */
  readonly root: IAutoMoviePartUse;

  /**
   * Defer the physical mass tables for readers that only need geometry.
   * Finish with AutoMovieGeometryModel.finishPartMass before reading
   * weights, moments, dimensions, the scene body or drive loads.
   */
  readonly mass?: "omit";

  /** Compile for insertion into a parent that may supply the nearest mass budget. */
  readonly reference?: true;

  /**
   * Optional resolver for `"part-model"` references returning raw root occurrences.
   *
   * Returns `null` when the referenced declaration is absent.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * Caller-supplied reference resolver callback on `IAutoMovieGeometryPartInput` consumed by `assemblePartModel` (`src/internal/part-model/assemblePartModel.ts`), keeping declaration lookup outside Geometry with no subject-specific rules. Unverified at HEAD (`a1d017bdfc6`) on green CI. Owner: Geometry implementation. Repair: verify with `assemblePart` on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Consumer: `assemblePartModel`.
   * - Demand, early exits | used | Invoked only for active `"part-model"` references when `resolveCompiled` does not already return a compiled record.
   * - Staging, independent groups, shared results, cancellation, declared motion, closed forms, solving, simulation, representation, simplify, approximation, final errors, reuse, count, instancing, GPU | inapplicable | Caller callback contract; verified through `assemblePart` (unverified at HEAD on green CI).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Stateless caller callback with no Geometry cache; bypassed whenever `resolveCompiled` supplies an already-compiled immutable record. Unverified at HEAD (`a1d017bdfc6`) on green CI. Owner: Geometry implementation. Repair: verify on green CI.
   *
   * - satisfied: false
   */
  readonly resolve?: (id: string) => IAutoMoviePartUse | null;

  /**
   * Optional resolver returning an already-compiled immutable part-model record for a
   * `"part-model"` reference. When provided and returning a non-null record, geometry and
   * mass tables are reused directly without rebuilding the child subtree.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * Caller-supplied compiled-reference hook on `IAutoMovieGeometryPartInput` consumed by `assemblePartModel` to reuse compiler-owned `IAutoMovieGeometryPartCompiled` records without subject-specific rules. Unverified at HEAD (`a1d017bdfc6`) on green CI. Owner: Geometry implementation. Repair: verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Consumer: `assemblePartModel`.
   * - Demand, early exits, staging, reuse | used | Checked before `resolve`; a non-null return skips rebuilding child geometry and local mass tables (`ebab2efc537` deferred frame enumerations `4/8 -> 0/0`).
   * - Independent groups, shared results, cancellation, declared motion, closed forms, solving, simulation, representation, simplify, approximation, final errors, count, instancing, GPU | inapplicable | Caller hook verified through `assemblePartModel.test.ts`; HEAD (`a1d017bdfc6`) has no green engine CI run yet.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Enables caller/compiler-owned cross-request reuse of compiled part references with zero Geometry global cache. Unverified at HEAD (`a1d017bdfc6`) on green CI. Owner: Geometry implementation. Repair: verify on green CI.
   *
   * - satisfied: false
   */
  readonly resolveCompiled?: (
    id: string,
    occurrencePath: readonly string[],
  ) => IAutoMovieGeometryPartCompiled | null;

  /**
   * Supply the bound use of one keyed copy by its occurrence path, for a caller that binds
   * each copy with sizes or choices of its own. Absent or `null`, the copy takes the use that
   * states it, with its own `values`.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * Caller-supplied keyed-copy binder callback on `IAutoMovieGeometryPartInput` consumed by `assemblePartModel`, keeping per-copy binding outside Geometry without subject rules. Unverified at HEAD (`a1d017bdfc6`) on green CI. Owner: Geometry implementation. Repair: verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Consumer: `assemblePartModel`.
   * - Demand, early exits | used | Called only for keyed repeated copies in active courses.
   * - Staging, independent groups, shared results, cancellation, declared motion, closed forms, solving, simulation, representation, simplify, approximation, final errors, reuse, count, instancing, GPU | inapplicable | Caller callback contract; verified through `assemblePartModel.test.ts` (HEAD unverified on green CI).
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
  ) => IAutoMoviePartUse | null;

  /**
   * Supply the forms of one bound shape, for a caller that keeps them. It answers as
   * `AutoMovieGeometryModel.buildForms` does, and its answer is only read. Absent, the
   * forms are built here.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * Caller-supplied form-store callback on `IAutoMovieGeometryPartInput` consumed by `assemblePartModel`, delegating cross-request form caching to the compiler session without subject rules. Unverified at HEAD (`a1d017bdfc6`) on green CI. Owner: Geometry implementation. Repair: verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Consumer: `assemblePartModel`.
   * - Demand, early exits, reuse | used | Invoked once per distinct interned form identity (`prepareFormIdentity`), bypassing repeated `modelForms` builds when the caller supplies a cached answer.
   * - Staging, independent groups, shared results, cancellation, declared motion, closed forms, solving, simulation, representation, simplify, approximation, final errors, count, instancing, GPU | inapplicable | Caller form-lookup hook; verified through `assemblePartModel.test.ts` (HEAD unverified on green CI).
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Delegates cross-request form reuse to the caller/compiler with zero Geometry module cache or `WeakMap`. Unverified at HEAD (`a1d017bdfc6`) on green CI. Owner: Geometry implementation. Repair: verify on green CI.
   *
   * - satisfied: false
   */
  readonly formsOf?: (
    input: Parameters<typeof modelForms>[0],
  ) => ReturnType<typeof modelForms>;

  /** Optional enclosing visual detail intent; defaults to `"low"` when absent. */
  readonly detail?: "low" | "high";

  /** Optional evaluated numeric quantities keyed by dimension name. */
  readonly bindings?: Readonly<Record<string, number>>;

  /** Optional unit names for `bindings` entries (such as `"m"`, `"deg"`, `"kg"`). */
  readonly units?: Readonly<Record<string, string>>;
}
