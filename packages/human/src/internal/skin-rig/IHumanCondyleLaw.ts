/** Where a mandible's two condyles stand and the path each of them glides on. */
export interface IHumanCondyleLaw {
  /**
   * The condyles' midpoint from the opening's centre of rotation, `[x, y]` mm in
   * the midsagittal plane.
   */
  centre: readonly [number, number];

  /** Distance between the two condyles' centres, mm. */
  width: number;

  /** Angle of the path below the forward direction where a glide starts, degrees. */
  slope: number;

  /** Path length over which that angle holds, mm. */
  straight: number;

  /** Path length at which the path has levelled out, mm. */
  end: number;

  /**
   * Bennett angle, degrees: how far the gliding condyle of a side shift turns
   * inward from the forward direction, seen from above.
   */
  inward: number;
}
