import type { ILinkTree } from "./ILinkTree";

/** List the link on which each link of a rig hangs, in the order of the rig. The root has `null`. */
export function listLinkParents(
  { links, joints = [] }: ILinkTree,
): ReadonlyMap<string, string | null> {
  const above: ReadonlyMap<string, string> = new Map(
    joints.map(({ parent, child }) => [child, parent]),
  );
  return new Map(links.map(({ id }) => [id, above.get(id) ?? null]));
}
