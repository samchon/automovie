import type { IAutoMovieMotionHumanHand } from "@automovie/interface";

import type { IHumanSelfActionPlace } from "./IHumanSelfActionPlace";

/** Where a raising self action lays a hand, how, and the way it swings there. */
export interface IHumanSelfActionRaise {
  /** The place the hand is held at. */
  place: IHumanSelfActionPlace;

  /**
   * The place the hand swings through halfway up and halfway down, so the arm
   * sweeps up in front of the body; a straight course when null.
   */
  via: IHumanSelfActionPlace | null;

  /** The hand shape held along the arm's course. */
  shape: Extract<IAutoMovieMotionHumanHand.Shape, "flat" | "fist">;

  /** The hand surface laid on the place. */
  surface: Extract<IAutoMovieMotionHumanHand.Surface, "palm" | "fist">;

  /** Whether both arms rise, each on its own side. */
  both: boolean;
}
