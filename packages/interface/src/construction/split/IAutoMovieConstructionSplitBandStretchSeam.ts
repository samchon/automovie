import type { IAutoMovieConstructionSplitSeam } from "./IAutoMovieConstructionSplitSeam";

/** The `kind: "seam"` variant of `IStretch`. */
export interface IAutoMovieConstructionSplitBandStretchSeam {
  /**
   * A host-ring arc or a prepared shared seam; stretches are supplied in
   * loop-clock order.
   */
  kind: "seam";

  /**
   * Prepared seam joining this stretch's forks, with millimetre geometry and
   * arc-length-share evaluation.
   */
  curve: IAutoMovieConstructionSplitSeam.ISeam;

  /**
   * True traverses the seam from its first end to its second; false reverses
   * that traversal in the band's loop.
   */
  forward: boolean;

  /**
   * Number of loop-clock intervals assigned to this stretch; all stretch
   * counts sum to the band's column count.
   */
  columns: number;
}
