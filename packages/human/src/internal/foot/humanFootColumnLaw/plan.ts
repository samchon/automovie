import type { IAutoMovieHumanFootColumnLaw } from "@automovie/interface";

import { fit } from "./fit";

export function plan(
  heights: readonly number[],
  along: readonly number[],
  across: readonly number[],
): IAutoMovieHumanFootColumnLaw.IPlan {
  return { along: fit(heights, along), across: fit(heights, across) };
}
