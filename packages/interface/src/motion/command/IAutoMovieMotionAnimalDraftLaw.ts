/** Tow a cart on the clock of a previous legged movement. */
export interface IAutoMovieMotionAnimalDraftLaw {
  /** The hitch and tow operation. */
  readonly type: "animalDraft";

  /** Id of an earlier legged movement, retaining its entire outcome. */
  readonly movement: string;

  /** Name of the cart and hitch binding. */
  readonly cart: string;
}
