import { AutoMovieGeometryPlainContentOperations } from "@automovie/geometry";

import type { ICollection } from "./inputs/ICollection";

/** Defer even the empty digest until it is needed. Only the collection keeps its own ids. */
export function createIdDigester(): (collection: ICollection | undefined) => string {
  let none: string | undefined;
  return (collection) => {
    if (!collection) {
      none ??= AutoMovieGeometryPlainContentOperations.digestPlainContent([]);
      return none;
    }
    collection.ids ??= AutoMovieGeometryPlainContentOperations.digestPlainContent([...collection.members.keys()]);
    return collection.ids;
  };
}
