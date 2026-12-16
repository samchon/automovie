/**
 * Body region that named garment panels must cover.
 *
 * The region belongs to wearer vertex identity, not to space, so the same
 * body material is tested in every pose of one topology.
 */
export interface IGarmentCoverageRequirement {
  /** Region label carried into the report. */
  name: string;

  /** Shell names that may cover the region. None present is a missing panel. */
  panels: string[];

  /**
   * Signed inset in metres for each wearer vertex, positive inside. Linear
   * interpolation across each triangle bounds the region, so a value of zero
   * lies on its boundary. A declared seam point takes the largest inset of its
   * copies, so the region includes it if any copy is inside.
   */
  inside: ArrayLike<number>;
}
