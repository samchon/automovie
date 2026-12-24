import type { IAutoMovieMotionMovementClothClosure } from "./IAutoMovieMotionMovementClothClosure";

/**
 * The slider drawn to a travel along the teeth.
 *
 * @todo Waits for the engine to draw an opening's rim along a chain of any rig,
 *   and to attach cloth points at declared times. Then those goals and
 *   attachments replace this type.
 */
export interface IAutoMovieMotionMovementClothClosureZip extends IAutoMovieMotionMovementClothClosure.IHands {
  readonly type: "zip";

  /**
   * The slider's travel from the first tooth in material metres, either way.
   *
   * @minimum 0
   */
  readonly travel: number;

  /** The film second the grip takes the slider. */
  readonly start: number;

  /** The film second the stroke ends, after `start`. */
  readonly end: number;
}
