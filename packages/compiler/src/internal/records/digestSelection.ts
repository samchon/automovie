import { AutoMovieGeometryPlainContentOperations } from "@automovie/geometry";

import type { IRead } from "./IRead";
import type { IMember } from "./inputs/IMember";
import type { ISelection } from "./inputs/ISelection";
import { pathKey } from "./pathKey";

/** Share a nested digest only for the very same immutable declaration and selector. */
export function digestSelection(
  selection: ISelection,
  member: IMember,
  path: IRead["path"],
  item: unknown,
): string {
  if (!selection.digests) return AutoMovieGeometryPlainContentOperations.digestPlainContent(item);
  let values = selection.digests.get(member);
  if (!values) selection.digests.set(member, (values = new Map()));
  const key = pathKey(path);
  const previous = values.get(key);
  if (previous !== undefined) return previous;
  const digest = AutoMovieGeometryPlainContentOperations.digestPlainContent(item);
  values.set(key, digest);
  return digest;
}
