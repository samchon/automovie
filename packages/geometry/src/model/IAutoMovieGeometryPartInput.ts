import type { IAutoMovieCompiledModel, IAutoMoviePartUse } from "@automovie/interface";

import type { AutoMovieGeometryPartLaws } from "./AutoMovieGeometryPartLaws";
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
  /**
   * Draw tables of a tree whose occurrences have already been bound.
   * Root keys are local and child keys use slash-separated occurrence names.
   * A compiled reference supplies its own tables at its insertion path.
   */
  readonly drawn?: Pick<IAutoMovieCompiledModel, "dimensions" | "provenance">;

  /** Request the active carrier at the authored attachment path. */
  readonly resolveCarrier?: (
    attach: NonNullable<IAutoMoviePartUse["attach"]>,
    source?: readonly (string | number)[],
  ) => AutoMovieGeometryPartLaws.Carrier | null;

  /** Stable identifier of the compiled model. */
  readonly id: string;

  /** Root part occurrence to assemble. */
  readonly root: IAutoMoviePartUse;

  /**
   * Control physical mass assembly for callers that do not need full inertia tables immediately:
   * - `"omit"`: defer mass aggregation while retaining `deferredMass` for `finishPartMass`.
   * - `"rig"`: pure geometric rig projection skipping all per-part volume/inertia integrals,
   *   cover/stock weights, balance/totalKg allocation, and mass tables (`deferredMass` absent;
   *   mass fields remain uncomputed/`null`).
   */
  readonly mass?: "omit" | "rig";

  /** Compile for insertion into a parent that may supply the nearest mass budget. */
  readonly reference?: true;

  /**
   * Optional resolver for `"part-model"` references returning raw root occurrences.
   *
   * Returns `null` when the referenced declaration is absent.
   */
  readonly resolve?: (id: string) => IAutoMoviePartUse | null;

  /**
   * Optional resolver returning an already-compiled immutable part-model record for a
   * `"part-model"` reference. When provided and returning a non-null record, geometry and
   * mass tables are reused directly without rebuilding the child subtree.
   */
  readonly resolveCompiled?: (
    id: string,
    occurrencePath: readonly string[],
  ) => IAutoMovieGeometryPartCompiled | null;

  /**
   * Supply the bound use of one keyed copy by its occurrence path, for a caller that binds
   * each copy with sizes or choices of its own. Absent or `null`, the copy takes the use that
   * states it, with its own `values`.
   */
  readonly resolveCopy?: (
    occurrencePath: readonly string[],
  ) => IAutoMoviePartUse | null;

  /**
   * Supply the forms of one bound shape, for a caller that keeps them. It answers as
   * `AutoMovieGeometryModel.buildForms` does, and its answer is only read. Absent, the
   * forms are built here.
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
