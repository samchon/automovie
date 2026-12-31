import type { IAutoMoviePart, IAutoMoviePartModel, IAutoMoviePartUse } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";

/** The model of a case that reads a declared part. */
export const asPartCase = (
  id: string,
  part: IAutoMoviePart,
  options?: Omit<IAutoMoviePartUse, "part">,
): IAutoMoviePartModel =>
  AutoMovieArchetypePart.model(id, AutoMovieArchetypePart.use(part, options));
