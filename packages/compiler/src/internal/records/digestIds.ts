import { AutoMovieGeometryPlainContentOperations as Plain } from "@automovie/geometry";

import type { ICollection } from "./inputs/ICollection";

// One digest for all sessions, and none until a missing list is read.
let none: string | undefined;

/** Digest of the ids of a collection in their order. */
export function digestIds(collection: ICollection | undefined): string {
  if (!collection) {
    none ??= Plain.digestPlainContent([]);
    return none;
  }
  collection.ids ??= Plain.digestPlainContent([...collection.members.keys()]);
  return collection.ids;
}
