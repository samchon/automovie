import type { IAutoMovieHumanFootColumnLaw } from "@automovie/interface";
import { Singleton } from "tstl";

import { law } from "./law";

/*
 * Each border's plan law over its knots' heights in lateral malleolus heights, built once.
 */
export const LAWS: Readonly<
  Record<"lateral" | "medial", Singleton<IAutoMovieHumanFootColumnLaw.IPlan>>
> = {
  lateral: law("lateral"),
  medial: law("medial"),
};
