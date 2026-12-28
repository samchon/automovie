import { AutoMovieGeometryPlainContentOperations as Plain } from "@automovie/geometry";

import type { ICollection } from "./inputs/ICollection";

/** One reader across sessions. A missing list has the same digest wherever it is read. */
export const digestIds = createIdDigester();

/** Defer even the empty digest until it is needed. Only the collection keeps its own ids. */
export function createIdDigester(): (collection: ICollection | undefined) => string {
  let none: string | undefined;
  return (collection) => {
    if (!collection) {
      none ??= Plain.digestPlainContent([]);
      return none;
    }
    collection.ids ??= Plain.digestPlainContent([...collection.members.keys()]);
    return collection.ids;
  };
}
