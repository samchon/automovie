/** A mechanism slid along the target's +X (a drawer, a slider). */
export interface IAutoMovieMotionHumanGripSlide {
  /** The variant's tag. */
  type: "slide";

  /** The travel along +X, metres; negative slides back. */
  travel: number;
}
