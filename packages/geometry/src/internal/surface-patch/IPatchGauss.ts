/** Gauss curvature beyond what a patch asks for, gathered at its vertices. */
export interface IPatchGauss {
  /** Missing angle less the one asked for, at each vertex. */
  excess: Float64Array;

  /** Its change with the displacement of each free vertex along its normal. */
  change: Map<number, number>[];
}
