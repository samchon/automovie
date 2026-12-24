/** Skin of one head as a distance from its centre in every direction. */
export interface IHumanHairShell {
  /** Height of the base of the neck over the centre, under which the shell does not stand for the skin, metres. */
  readonly base: number;

  /**
   * Distance from the centre to the skin along a direction, metres.
   *
   * @param x Forward part of the direction, which need not have unit length.
   * @param y Upward part.
   * @param z Part to the right.
   */
  readonly radius: (x: number, y: number, z: number) => number;

  /**
   * Move a point of a hair out of the skin.
   *
   * @param points Points from the centre of the head, metres, changed in place.
   * @param at Index of the point's first number.
   * @param margin Least clearance, metres.
   */
  readonly clear: (points: Float64Array, at: number, margin: number) => void;
}
