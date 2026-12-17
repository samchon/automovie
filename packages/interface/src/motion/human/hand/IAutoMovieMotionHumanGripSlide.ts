/** A mechanism slid along an axis of the target (a drawer, a slider). */
export interface IAutoMovieMotionHumanGripSlide {
  /** The variant's tag. */
  type: "slide";

  /**
   * The travel along the axis.
   *
   * - A number: metres; negative slides back.
   * - `forwardStop`: from where the site's joint stands as the action is entered to
   *   its upper stop.
   * - `rest`: from where it stands back to zero.
   */
  travel: number | "forwardStop" | "rest";

  /**
   * The axis: the target's +X, or its outward normal, along which a drawer's
   * face is pulled; `x` when absent.
   */
  along?: "x" | "normal";
}
