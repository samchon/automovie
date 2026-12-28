import { AutoMovieArchetypePart } from "@automovie/archetypes";
import type { IAutoMoviePart, IAutoMoviePartModel } from "@automovie/interface";

/** A part as a thing of its own, which a staging names by its id. */
export function partModel(id: string, part: IAutoMoviePart): IAutoMoviePartModel {
  return AutoMovieArchetypePart.model(id, AutoMovieArchetypePart.use(part));
}
