/** A named scalar quantity on one subject. */
export interface IAutoMovieMotionScalarChannel {
  /** The quantity carried by this channel. */
  readonly type: "scalar";

  /**
   * Subject identity in this composition.
   *
   * @minLength 1
   */
  readonly entity: string;

  /**
   * Component name on that subject.
   *
   * @minLength 1
   */
  readonly name: string;

  /** Quantity and display unit. */
  readonly unit: "ratio" | "metres" | "degrees" | "seconds" | "scalar";
}
