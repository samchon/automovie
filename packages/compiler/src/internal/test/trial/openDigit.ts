import type { IAutoMovieInstantReference, IAutoMovieStagingGoal } from "@automovie/interface";

import type { ITrialDigit } from "./ITrialDigit";
import { TRIAL_LOCATION } from "./TRIAL_LOCATION";

/** The wish that a digit is nearly straight at one moment: each bend at 0.15 of its range. */
export function openDigit(id: string, digit: ITrialDigit, at: IAutoMovieInstantReference): readonly IAutoMovieStagingGoal[] {
  return digit.bends.map((coordinate, index) => ({
    type: "goal", id: `${id}${index + 1}`, location: TRIAL_LOCATION, when: { type: "moment", at },
    aim: {
      type: "measure", measure: { type: "coordinate", coordinate },
      within: { least: { type: "range", coordinate, share: 0.15 }, most: { type: "range", coordinate, share: 0.15 } },
    },
  }));
}
