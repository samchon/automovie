import type { IAutoMovieMotionFrameTarget } from "../../frame/IAutoMovieMotionFrameTarget";

/**
 * A mechanism slid along an axis of the target (a drawer, a slider).
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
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
   * - `to`: until the site stands level with this place along the axis, or the
   *   joint's stop if that comes first, as a bowstring is drawn to the face.
   */
  travel:
    | number
    | "forwardStop"
    | "rest"
    | { readonly to: IAutoMovieMotionFrameTarget };

  /**
   * The axis: the target's +X, or its outward normal, along which a drawer's
   * face is pulled; `x` when absent.
   */
  along?: "x" | "normal";
}
