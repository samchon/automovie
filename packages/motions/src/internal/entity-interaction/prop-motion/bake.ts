import type {
  IAutoMovieMotionHumanPrecisionDeck,
  IAutoMoviePhysicalCoupledTargetError,
  IAutoMovieResult,
} from "@automovie/interface";

import { bakeDeck } from "../../nonhuman-transport/bakeDeck";

/**
 * Bake a released ball on its playing surface and what it does to loose
 * targets: a bowling ball on the lane and its pins, a cue ball and its object
 * balls, a putt on the green.
 *
 * @throws {RangeError} For a duration that is not whole 120 Hz intervals
 *   inside its step budget, a negative release and a body of more than one
 *   segment: correct the duration, the release or the profile.
 */
export function bake(
  input: IAutoMovieMotionHumanPrecisionDeck,
): Promise<IAutoMovieResult<IAutoMovieMotionHumanPrecisionDeck.IResult, IAutoMoviePhysicalCoupledTargetError, null>> {
  return bakeDeck(input);
}
