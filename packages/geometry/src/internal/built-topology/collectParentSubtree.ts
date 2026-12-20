/**
 * Visit root IDs and their descendants in breadth-first discovery order,
 * preserving declaration order among each parent's children and keeping
 * undeclared roots.
 */
export function collectParentSubtree(
  nodes: readonly { readonly id: string; readonly parent?: string | null }[],
  roots: readonly string[],
): string[] {
  const children: Map<string, string[]> = new Map();
  for (const node of nodes) {
    const parent: string | null | undefined = node.parent;
    if (parent === null || parent === undefined) continue;
    let list: string[] | undefined = children.get(parent);
    if (list === undefined) {
      list = [];
      children.set(parent, list);
    }
    list.push(node.id);
  }
  const visited: Set<string> = new Set();
  const queue: string[] = [];
  for (const id of roots) {
    if (visited.has(id)) continue;
    visited.add(id);
    queue.push(id);
  }
  for (let index: number = 0; index < queue.length; ++index) {
    const kids: readonly string[] | undefined = children.get(queue[index]!);
    if (kids === undefined) continue;
    for (const id of kids) {
      if (visited.has(id)) continue;
      visited.add(id);
      queue.push(id);
    }
  }
  return queue;
}
