import type { IAutoMovieHumanFootColumnLaw } from "@automovie/interface";
import { Singleton } from "tstl";

import { humanFootColumnLaw } from "./humanFootColumnLaw";

/**
 * Each border's plan law over its knots' heights in lateral malleolus heights, built once.
 */
export const HUMAN_FOOT_COLUMN_LAWS: Readonly<
  Record<"lateral" | "medial", Singleton<IAutoMovieHumanFootColumnLaw.IPlan>>
> = {
  lateral: humanFootColumnLaw("lateral"),
  medial: humanFootColumnLaw("medial"),
};
