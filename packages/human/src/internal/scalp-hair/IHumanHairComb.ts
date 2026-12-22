/** Combs the hairs of one parted head to either side of the face. */
export interface IHumanHairComb {
  /**
   * Comb one hair and cut it.
   *
   * @param root Index of the follicle.
   * @param side Side of the part, 1 to the right and -1 to the left.
   * @param end Height of its cut over the centre of the head, metres.
   * @param reach Distance of the style's surface from the axis of the head, metres.
   * @param length Length of a hair that ends over the cut, null for a full one, metres.
   * @param path Points from the centre of the head, filled from root to tip.
   */
  readonly comb: (
    root: number,
    side: number,
    end: number,
    reach: number,
    length: number | null,
    path: Float64Array,
  ) => void;
}
