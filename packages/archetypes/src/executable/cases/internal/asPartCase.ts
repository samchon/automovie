import type { IAutoMoviePart, IAutoMoviePartModel } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../models/core/AutoMovieArchetypePart";

/** The model of a case that reads a declared part. */
export const asPartCase = (id: string, part: IAutoMoviePart): IAutoMoviePartModel =>
  AutoMovieArchetypePart.model(id, AutoMovieArchetypePart.use(part));
