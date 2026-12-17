/** Wheels that roll without slip over the ground another slide travels. */
export interface IAutoMovieMotionTravelRoll {
  /** The rolling wheels. */
  readonly type: "roll";

  /**
   * The wheels' revolute or continuous links.
   *
   * @minItems 1
   */
  readonly links: readonly string[];

  /**
   * The wheels' diameter, metres.
   *
   * @exclusiveMinimum 0
   */
  readonly diameter: number;

  /** The prismatic link whose travel they roll. */
  readonly along: string;

  /** The cue or film second they start to roll, locked before; the start when absent. */
  readonly start?: string | number;
}
