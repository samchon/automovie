import { AutoMovieArchetypePart } from "@automovie/archetypes";
import type { IAutoMoviePart, IAutoMoviePartModel } from "@automovie/interface";

/** A part as a thing of its own, which a staging names by its id. */
export function partModel(id: string, part: IAutoMoviePart): IAutoMoviePartModel {
  return AutoMovieArchetypePart.model(id, AutoMovieArchetypePart.use(part));
}
export namespace partModel {
  /** Construct the archetype and its model together, so a case can supply the whole factory. */
  export function from<Args extends unknown[]>(
    id: string, create: (...args: Args) => IAutoMoviePart, ...args: NoInfer<Args>
  ): IAutoMoviePartModel {
    return partModel(id, create(...args));
  }
}
