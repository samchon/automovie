/** Neck, shoulders and trunk that long hair lies on. */
export interface IHumanHairBody {
  /**
   * Move a point of a hair out of the body.
   *
   * @param points Points from the centre of the head, metres, changed in place.
   * @param at Index of the point's first number.
   * @param margin Least clearance, metres.
   * @param side One to go to the front of the body, minus one to its back.
   * @returns Whether the point was moved.
   */
  readonly clear: (
    points: Float64Array,
    at: number,
    margin: number,
    side: number,
  ) => boolean;

  /**
   * Side of the body on which a hair goes down.
   *
   * @param x Place of the hair forward of the middle of the head, metres.
   * @param z Place to its right.
   * @returns One for the front, minus one for the back.
   */
  readonly side: (x: number, z: number) => 1 | -1;

  /** Height over which no hair meets the body, metres. */
  readonly roof: number;
}
