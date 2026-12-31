import type { IAutoMovieExternalMotionNodeInspection } from "@automovie/interface";

import type { IAutoMovieJointMapping } from "../../motion/IAutoMovieJointMapping";

/**
 * Finds the node of each named joint by the node's exact name.
 *
 * The first entry of a node or a joint counts, and a later one is listed. A name that
 * no node has, or that several share, binds nothing and is listed too.
 */
export function bindJointNames<Joint extends string>(
  nodes: readonly Pick<IAutoMovieExternalMotionNodeInspection, "id" | "name">[],
  naming: IAutoMovieJointMapping<Joint>,
): IAutoMovieJointMapping.IBinding<Joint> {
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
    repeated: [],
    unmapped: [],
  };
  const taken: Set<string> = new Set<string>();
  const seenFrom: Set<string> = new Set<string>();
  const sources: Set<string> = new Set<string>();
  const joints: Set<string> = new Set<string>();
  for (const { from, to } of naming.entries) {
    const ids: string[] = named.get(from) ?? [];
    if (!seenFrom.has(from)) {
      seenFrom.add(from);
      for (const id of ids) taken.add(id);
    }
    if (sources.has(from) || joints.has(to)) {
      binding.repeated.push({ from, to });
      continue;
    }
    sources.add(from);
    joints.add(to);
    if (ids.length === 0) binding.missing.push({ from, to });
    else if (ids.length === 1) binding.pairs.push({ node: ids[0]!, joint: to });
    else binding.ambiguous.push({ from, to, nodes: ids });
  }
  binding.unmapped = nodes
    .map(({ id }: Pick<IAutoMovieExternalMotionNodeInspection, "id">): string => id)
    .filter((id: string): boolean => taken.has(id) === false);
  return binding;
}
