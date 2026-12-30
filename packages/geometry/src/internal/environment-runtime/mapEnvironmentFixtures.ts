import type { IAutoMovieEnvironmentMechanism } from "@automovie/interface";

import type { IPathTree } from "../path-tree/IPathTree";

/** Keep literal path segments while assigning each occurrence its own fixture values. */
export function mapEnvironmentFixtures(
  source: IPathTree<string, IAutoMovieEnvironmentMechanism>,
  map: (fixture: IAutoMovieEnvironmentMechanism) => IAutoMovieEnvironmentMechanism,
): IPathTree<string, IAutoMovieEnvironmentMechanism> {
  if (!source.value && !source.next.size) return source;
  const result: IPathTree<string, IAutoMovieEnvironmentMechanism> = { next: new Map() };
  if (source.value) result.value = map(source.value);
  for (const [key, child] of source.next) result.next.set(key, mapEnvironmentFixtures(child, map));
  return result;
}
