import type { IAutoMovieHumanHeadLayout } from "@automovie/interface";
import { AutoMovieHumanHeadBackProfile } from "../../../generation/AutoMovieHumanHeadBackProfile";

import { backProfile } from "./backProfile";

export function cranialBack(
  plan: IAutoMovieHumanHeadLayout,
  y: number,
): number {
  return plan.centre - AutoMovieHumanHeadBackProfile.at(backProfile(plan), y);
}
