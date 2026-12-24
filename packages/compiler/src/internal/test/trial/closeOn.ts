import type { IAutoMovieBodySet, IAutoMovieStagingGoal, IAutoMovieStagingInterval } from "@automovie/interface";

import type { ITrialDigit } from "./ITrialDigit";
import { TRIAL_LOCATION } from "./TRIAL_LOCATION";

/** The wish of each segment of a digit to touch something, by the joints of that digit alone. */
export function closeOn(id: string, digit: ITrialDigit, on: IAutoMovieBodySet, during: IAutoMovieStagingInterval, later: number = digit.later): readonly IAutoMovieStagingGoal[] {
  return digit.links.map((link, index) => ({
    type: "goal", id: `${id}${index + 1}`, location: TRIAL_LOCATION, when: during, by: digit.bends,
    aim: {
      type: "measure", within: { most: 0 }, tolerance: 0.003,
      measure: { type: "clearance", a: { bodies: [link.body], only: [link], carried: false }, b: on },
    },
    approach: { own: digit.bends.map((coordinate) => ({ coordinate, later })) },
  }));
}
