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

  /**
   * Retain a prior compiled result to reuse its prepared dependencies.
   * A serialized or copied result without preparation starts a fresh resolution.
   */
  readonly previous?: IAutoMovieGeometryPartSpaceCompiled;

  /**
   * Control physical mass assembly for part occurrences in the space:
   * - `"omit"`: defer mass aggregation to `finishPartMass` while retaining `deferredMass`.
   * - `"rig"`: pure geometric rig and placement projection skipping all volume, centroid,
   *   mass and inertia calculations on every part occurrence.
   */
  readonly mass?: "omit" | "rig";

  /**
   * Supply the settled assembly for this exact bound use and occurrence path,
   * including its relative findings. Return undefined to assemble with the
   * readers below when a dependency cannot be tracked independently.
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
   */
  readonly resolveCompiled?: (
    id: string,
    occurrencePath: readonly string[],
    spacePath: readonly string[],
  ) => IAutoMovieGeometryPartCompiled | null;

  /**
   * Optional supplier of the bound use of one keyed copy, as an assembled part takes it.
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
   */
  readonly scaleOf?: (path: readonly string[]) => number | undefined;

  /**
   * Scoped occurrence paths currently replaced by active staged bodies (`IAutoMovieStagingBody.replaces.path`).
   * Replaced occurrences retain their routing identity while suppressing duplicate static
   * geometry, obstacles and lights in the compiled space.
   */
  readonly replacedPaths?: readonly (readonly string[])[];
}
