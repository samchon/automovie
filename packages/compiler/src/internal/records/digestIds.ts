import { AutoMovieGeometryPlainContentOperations as Plain } from "@automovie/geometry";

import type { ICollection } from "./inputs/ICollection";

const NONE: string = Plain.digestPlainContent([]);

/** Digest of the ids of a collection in their order. */
export function digestIds(collection: ICollection | undefined): string {
  if (!collection) return NONE;
  collection.ids ??= Plain.digestPlainContent([...collection.members.keys()]);
  return collection.ids;
}
