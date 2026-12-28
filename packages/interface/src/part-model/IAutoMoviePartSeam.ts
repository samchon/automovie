import type { IAutoMovieModelDeclaration } from "../model/declaration/IAutoMovieModelDeclaration";
import type { IAutoMoviePartRef } from "./IAutoMoviePartRef";
import type { IAutoMoviePartSeamPolicy } from "./IAutoMoviePartSeamPolicy";

/**
 * Visual surface-join request between two compatible boundaries on one rigid link.
 *
 * Realized only when both ends resolve to `"high"` detail; never alters physical
 * placement, collision solids, mass or structural anchors.
 */
export interface IAutoMoviePartSeam {
  /** First boundary reference on a direct child occurrence. */
  readonly a: IAutoMoviePartRef;

  /** Second boundary reference on a direct child occurrence. */
  readonly b: IAutoMoviePartRef;

  /** Continuity order and tolerances governing the join. */
  readonly policy: IAutoMoviePartSeamPolicy;

  /** Draw choice conditions gating whether this seam applies. */
  readonly when?: IAutoMovieModelDeclaration.IOccurrence["when"];
}
