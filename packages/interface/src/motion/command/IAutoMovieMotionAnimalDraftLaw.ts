/** Tow a cart on the clock of a previous legged movement. */
export interface IAutoMovieMotionAnimalDraftLaw {
  /** The hitch and tow operation. */
  readonly type: "animalDraft";

  /**
   * Earlier movement slot, retaining its entire outcome.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly movement: number;

  /** Name of the cart and hitch binding. */
  readonly cart: string;
}
