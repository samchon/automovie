import type { IAutoMovieMotionHumanPrecisionDeck } from "../../human/templates/interaction/IAutoMovieMotionHumanPrecisionDeck";

/**
 * A pocket measured on the bed plane.
 *
 * @todo Waits for the engine to relate measured distances, angles, contacts and
 *   forces to bounds. Then that relation, a compiled shape or a pair of frames
 *   replaces this type.
 */
export interface IAutoMovieMotionRigidPocket extends IAutoMovieMotionHumanPrecisionDeck.IPocket {
  readonly type: "pocket";
}
