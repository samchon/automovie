import type { IHumanCanonicalChartEntry } from "./IHumanCanonicalChartEntry";

/**
 * Disjoint, exhaustive partition of one eye globe's triangles into its
 * anterior corneal exterior cap and its scleral/iris/pupil interior chart.
 */
export interface IHumanEyeChartPartition {
  /** Wearer side of the eye globe. */
  readonly side: "left" | "right";

  /** Canonical chart entry for the interior (sclera, iris, pupil) region. */
  readonly interiorChart: IHumanCanonicalChartEntry;

  /** Canonical chart entry for the corneal exterior region. */
  readonly exteriorChart: IHumanCanonicalChartEntry;

  /** Triangle indices assigned to the interior chart, ascending. */
  readonly interiorFaces: Int32Array;

  /** Triangle indices assigned to the corneal exterior chart, ascending. */
  readonly exteriorFaces: Int32Array;

  /** Scaled limbus radius used for classification, metres. */
  readonly limbusRadius: number;
}
