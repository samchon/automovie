import type { IAutoMovieHumanHeadLayout } from "@automovie/interface";

import { smooth } from "./smooth";

export function centreAt(plan: IAutoMovieHumanHeadLayout, y: number): number {
  return (
    plan.neck.x +
    (plan.centre - plan.neck.x) *
      smooth((y - plan.y0) / (plan.landmarks.tragion[1] - plan.y0))
  );
}
