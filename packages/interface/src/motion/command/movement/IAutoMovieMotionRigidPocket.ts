import type { IAutoMovieMotionHumanPrecisionDeck } from "../../human/templates/interaction/IAutoMovieMotionHumanPrecisionDeck";

/** A pocket measured on the bed plane. */
export interface IAutoMovieMotionRigidPocket extends IAutoMovieMotionHumanPrecisionDeck.IPocket {
  readonly type: "pocket";
}
