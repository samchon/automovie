import { EnvironmentFault } from "./EnvironmentFault";

interface IRegionPath {
  readonly path: readonly string[];
  readonly inside?: readonly string[] | null;
}

/** Remove every edge in a cycle before deciding inheritance or overlap exemptions. */
export function prepareRegionParents(regions: readonly IRegionPath[]) {
  const count: number = regions.length;
  const indices = new Map<string, number>();
  for (const [i, region] of regions.entries()) indices.set(JSON.stringify(region.path), i);
  const errors = new Map<number, string>();
  const treeParent: number[] = regions.map(({ inside }, i) => {
    if (!inside) return -1;
    const parent = indices.get(JSON.stringify(inside));
    if (parent === undefined) errors.set(i, "Missing parent region " + JSON.stringify(inside));
    else if (parent === i) errors.set(i, "Region cannot contain itself " + JSON.stringify(inside));
    else return parent;
    return -1;
  });
  const color = new Uint8Array(count);
  for (let i = 0; i < count; ++i) {
    if (color[i]) continue;
    const path: number[] = [];
    let cur: number = i;
    while (cur !== -1 && !color[cur]) {
      color[cur] = 1;
      path.push(cur);
      cur = treeParent[cur]!;
    }
    if (cur !== -1 && color[cur] === 1) {
      for (let j = path.indexOf(cur); j < path.length; ++j) {
        const node: number = path[j]!;
        errors.set(node, "Cyclic parent region " + JSON.stringify(regions[node]!.inside));
        treeParent[node] = -1;
      }
    }
    for (const node of path) color[node] = 2;
  }
  const faults: EnvironmentFault[] = [];
  for (const [i, region] of regions.entries()) {
    const message = errors.get(i);
    if (message) faults.push(new EnvironmentFault(["entries", ...region.path, "content", "inside"], message));
  }
  // Build forest adjacency and assign Euler-tour DFS timestamps (O(N) memory, O(1) ancestor test).
  const children: number[][] = Array.from({ length: count }, () => []);
  const roots: number[] = [];
  for (let i: number = 0; i < count; ++i) {
    const p: number = treeParent[i]!;
    if (p === -1) roots.push(i);
    else children[p]!.push(i);
  }
  const tin: number[] = new Array<number>(count).fill(0);
  const tout: number[] = new Array<number>(count).fill(0);
  let timer: number = 0;
  for (const root of roots) {
    const stack: { readonly node: number; childIdx: number }[] = [{ node: root, childIdx: 0 }];
    tin[root] = ++timer;
    while (stack.length > 0) {
      const top = stack[stack.length - 1]!;
      const kids = children[top.node]!;
      if (top.childIdx < kids.length) {
        const next: number = kids[top.childIdx++]!;
        tin[next] = ++timer;
        stack.push({ node: next, childIdx: 0 });
      } else {
        tout[top.node] = timer;
        stack.pop();
      }
    }
  }

  function isAncestor(ancestor: IRegionPath, descendant: IRegionPath): boolean {
    const a = indices.get(JSON.stringify(ancestor.path))!;
    const b = indices.get(JSON.stringify(descendant.path))!;
    return tin[a]! < tin[b]! && tout[b]! <= tout[a]!;
  }
  return { treeParent, tin, tout, faults, isAncestor };
}
