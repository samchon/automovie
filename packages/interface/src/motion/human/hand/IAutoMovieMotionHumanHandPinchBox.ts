import type { IAutoMoviePhysicalShapeBox } from "../../../physics/IAutoMoviePhysicalShapeBox";
import type { IAutoMovieMotionHumanHand } from "./IAutoMovieMotionHumanHand";

/**
 * A box pinched by its two x faces, `2 * box.halfExtents.x` apart.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanHandPinchBox {
  /** The variant's tag. */
  type: "box";

  /** The box; turn its shape so the faces to pinch are its x faces. */
  box: IAutoMoviePhysicalShapeBox;

  /**
   * The face the box rests on, in the box's own frame about its centre. Its
   * normal is square to x and points out of the box toward the support's free
   * side. None when the box is pinched in the air.
   */
  support?: IAutoMovieMotionHumanHand.IPlane;
}
