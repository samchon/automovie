import { compareCodeUnits } from "../text-order/compareCodeUnits";

/** Parent-first topology, with sibling order independent of declaration order. */
export function orderLinks(tree: {
  readonly rootLink: string;
  readonly links: ReadonlyMap<string, { readonly parent: string | null }>;
}): string[] {
  const ordered: string[] = [];
  const children: Map<string | null, string[]> = new Map();
  for (const [id, node] of tree.links) {
    const list: string[] | undefined = children.get(node.parent);
    if (list) list.push(id);
    else children.set(node.parent, [id]);
  }
  for (const list of children.values()) list.sort(compareCodeUnits);
  const queue: string[] = [tree.rootLink];
  const seen: Set<string> = new Set([tree.rootLink]);
  let head: number = 0;
  while (head < queue.length) {
    const id: string = queue[head++]!;
    ordered.push(id);
    for (const child of children.get(id) ?? []) {
      if (seen.has(child)) continue;
      seen.add(child);
      queue.push(child);
    }
  }
  return ordered;
}
