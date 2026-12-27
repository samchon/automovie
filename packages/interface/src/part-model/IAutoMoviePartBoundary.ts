import type { IAutoMovieConstructionLoft } from "../construction/assembly/IAutoMovieConstructionLoft";

/**
 * Exportable visual boundary at one labelled end ring of a support loft.
 *
 * Carries loop identity, editable strip depth in metres, internal cap intent,
 * material and UV ownership so an enclosing assembly can request a G0 or G1
 * surface join without altering physical layout or collision geometry.
 */
export interface IAutoMoviePartBoundary {
  /** Source feature name (`"drawing"` for a leaf, or a mapped feature on an import). */
  readonly feature: string;

  /** Support loft owning the end ring, its loops, holes, marks and guides. */
  readonly profile: IAutoMovieConstructionLoft;

  /** Named loop in `profile.loops` (outer or hole) supplying this boundary ring. */
  readonly loop: string;

  /** End section of `loop` forming the boundary ring. */
  readonly end: "first" | "last";

  /**
   * Depth in metres along stations from the end ring into the part within which
   * surface refinement may adjust geometry. Zero forbids modifying stations.
   *
   * @minimum 0
   */
  readonly strip: number;

  /** Whether the internal end cap is kept or removed across a through seam. */
  readonly cap: "keep" | "remove";

  /** Material identifier owned by this side of the boundary. */
  readonly material: string;

  /** UV coordinate policy across the boundary: `"split"` keeps separate islands, `"continuous"` stitches UVs. */
  readonly uv: "split" | "continuous";
}
