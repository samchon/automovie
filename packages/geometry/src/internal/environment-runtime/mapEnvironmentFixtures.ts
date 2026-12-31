import type { IPathTree } from "../path-tree/IPathTree";
import type { IEnvironmentState } from "./IEnvironmentState";

/** Keep literal path segments while assigning each occurrence its own fixture values. */
export function mapEnvironmentFixtures(
  source: IEnvironmentState["fixtures"],
  map: (fixture: IEnvironmentState.IFixture) => IEnvironmentState.IFixture,
): IEnvironmentState["fixtures"] {
  if (!source.value && !source.next.size) return source;
  const result: IPathTree<string, IEnvironmentState.IFixture> = { next: new Map() };
  if (source.value) result.value = map(source.value);
  for (const [key, child] of source.next) result.next.set(key, mapEnvironmentFixtures(child, map));
  return result;
}
