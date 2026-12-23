import type { IAutoMovieExternalMotionNodeInspection } from "@automovie/interface";

import type { IAutoMovieJointMapping } from "../../motion/IAutoMovieJointMapping";

/**
 * Finds the node of each named joint by the node's exact name.
 *
 * The naming is refused if it names a node or a joint twice, because it then
 * contradicts itself. A name that no node has, or that several share, binds
 * nothing and is listed.
 */
export function bindJointNames<Joint extends string>(
  nodes: readonly Pick<IAutoMovieExternalMotionNodeInspection, "id" | "name">[],
  naming: IAutoMovieJointMapping<Joint>,
): IAutoMovieJointMapping.IBinding<Joint> {
  for (const side of ["from", "to"] as const) {
    const seen: Set<string> = new Set<string>();
    for (const entry of naming.entries) {
      if (seen.has(entry[side]))
        throw new Error(
          `Joint mapping "${naming.name}" repeats the ${side === "from" ? "node" : "joint"} "${entry[side]}".`,
        );
      seen.add(entry[side]);
    }
  }
  const named: Map<string, string[]> = new Map<string, string[]>();
  for (const { id, name } of nodes) {
    if (name === null) continue;
    const ids: string[] | undefined = named.get(name);
    if (ids === undefined) named.set(name, [id]);
    else ids.push(id);
  }
  const binding: IAutoMovieJointMapping.IBinding<Joint> = {
    pairs: [],
    missing: [],
    ambiguous: [],
    unmapped: [],
  };
  const taken: Set<string> = new Set<string>();
  for (const { from, to } of naming.entries) {
    const ids: string[] = named.get(from) ?? [];
    for (const id of ids) taken.add(id);
    if (ids.length === 0) binding.missing.push({ from, to });
    else if (ids.length === 1) binding.pairs.push({ node: ids[0]!, joint: to });
    else binding.ambiguous.push({ from, to, nodes: ids });
  }
  binding.unmapped = nodes
    .map(({ id }: Pick<IAutoMovieExternalMotionNodeInspection, "id">): string => id)
    .filter((id: string): boolean => taken.has(id) === false);
  return binding;
}
