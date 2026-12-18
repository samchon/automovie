import type { IAutoMovieMotionFrameTarget } from "./IAutoMovieMotionFrameTarget";

/**
 * The place one frame had beside another as the action is entered, kept beside a
 * third: where a walker stands once the cart in front has reached its mark, or
 * where each foot of a stance lands on the next deck.
 *
 * @example
 *   // Stand as far behind the cart at its mark as behind the cart now.
 *   const place: IAutoMovieMotionFrameTargetKept = {
 *     type: "kept",
 *     of: { type: "root" },
 *     from: { type: "root", entity: "cart" },
 *     to: { type: "world", transform: arrival },
 *   };
 */
export interface IAutoMovieMotionFrameTargetKept<
  Of = IAutoMovieMotionFrameTarget,
> {
  /** The variant. */
  type: "kept";

  /** The frame whose place is kept, read as the action is entered. */
  of: Of;

  /** The frame it is placed beside, read as the action is entered. */
  from: Of;

  /** The frame it is placed beside instead. */
  to: Of;

  /**
   * What is kept. `frame` keeps the place and the heading in the other frame's
   * axes, so both turn with `to`. `world` keeps the displacement and the heading
   * along the world's axes. `frame` when absent.
   */
  axes?: "frame" | "world";
}
