import type { IAutoMovieHumanEyeTurn } from "@automovie/interface";

/**
 * How far the eye of an adult can turn, degrees, where nothing is known of the person.
 *
 * Derived: the mean of `HUMAN_EYE_TURN` and two standard deviations of the same
 * people, 8.0 down, 7.6 up, 6.8 out and 7.2 in, so 98 of 100 turn no farther.
 *
 * @reference W. J. Lee et al., Eye 33, 2019, 1145-1151,
 *   doi:10.1038/s41433-019-0376-4: the means and deviations.
 */
export const HUMAN_EYE_LIMIT: Readonly<Required<IAutoMovieHumanEyeTurn>> = {
  down: 63.1,
  up: 43.1,
  outer: 57.8,
  inner: 59.3,
};
