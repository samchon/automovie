import type { IAutoMovieHumanHeadLayout } from "@automovie/interface";

import { readHumanQuinticShare } from "../../shape-curves/readHumanQuinticShare";

/** Level planes drift from the neck's own axis to the skull's; they never tilt across the jaw. */
export function humanHeadMassProfileCentreAt(
  plan: IAutoMovieHumanHeadLayout,
  y: number,
): number {
  return (
    plan.neck.x +
    (plan.centre - plan.neck.x) *
      readHumanQuinticShare((y - plan.y0) / (plan.landmarks.tragion[1] - plan.y0))
  );
}
