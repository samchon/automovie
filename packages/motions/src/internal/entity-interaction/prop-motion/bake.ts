import type { IAutoMovieMotionHumanPrecisionDeck } from "@automovie/interface";
import { bakeDeck } from "../../nonhuman-transport/bakeDeck";

/**
 * Bake a released ball on its playing surface and what it does to loose
 * targets: a bowling ball on the lane and its pins, a cue ball and its object
 * balls, a putt on the green.
 *
 * Use it after the performer's release, with the ball's displayed pose and
 * velocity, and show the props from the returned cache with its film second
 * offset. For a flight that meets nothing, use the performance's launch.
 *
 * The bodies are one rigid simulation at 120 Hz, so contact order and target
 * motion follow the profiles and materials given. Skill and seed change
 * nothing.
 *
 * @param input The release, the fixed surface, the placed targets and the
 *   simulated extent.
 * @returns The replay of every body and the first target the ball strikes, if
 *   any.
 * @throws {RangeError} For a duration that is not whole 120 Hz intervals
 *   inside its step budget, a negative release and a body of more than one
 *   segment: correct the duration, the release or the profile.
 */
export function bake(
  input: IAutoMovieMotionHumanPrecisionDeck,
): Promise<IAutoMovieMotionHumanPrecisionDeck.IResult> {
  return bakeDeck(input);
}
