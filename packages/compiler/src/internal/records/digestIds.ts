import { digest } from "../content";
import type { ICollection } from "./inputs/ICollection";

const NONE: string = digest([]);

/** Digest of the ids of a collection in their order. */
export function digestIds(collection: ICollection | undefined): string {
  if (!collection) return NONE;
  collection.ids ??= digest([...collection.members.keys()]);
  return collection.ids;
}
