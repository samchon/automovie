import type { IAutoMoviePart, IAutoMoviePartModel } from "@automovie/interface";

import { asPartCase } from "./asPartCase";

/** The model of a case: a registered model as it is, a declared part as the one use of its model. */
export const asCase = (built: IAutoMoviePart | IAutoMoviePartModel): IAutoMoviePartModel =>
  built.type === "part-model" ? built : asPartCase("case", built);
