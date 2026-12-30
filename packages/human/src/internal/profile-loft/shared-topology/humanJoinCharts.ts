import type { IHumanSkinNode } from "../IHumanSkinNode";

interface ICharts {
  readonly hosts: string[];
  readonly relief: string[];
}

/**
 * Restrict a trim fibre to its incident skin. A raised or recessed detail
 * with no independent grid rides the first chart it meets in the solid
 * tree. Resolve paired children separately so that a shaft cannot borrow
 * the crease or nail belonging to its reflection.
 */
export function humanJoinCharts(
  assembly: IHumanSkinNode,
  names: readonly string[],
  owners: Int32Array,
  count: number,
  bands: Iterable<{ readonly sites: readonly (readonly number[])[] }>,
  trims: Iterable<number>,
  webs: Iterable<number>,
) {
  const charted = new Set<string>();
  for (let i: number = 0; i < count; ++i) charted.add(names[owners[i]!]!);
  const details = new Map<string, Set<string>>();
  function visit(node: IHumanSkinNode, suffix: string): ICharts {
    if (typeof node === "string") {
      const part = node + suffix;
      return charted.has(part) ? { hosts: [part], relief: [] } : { hosts: [], relief: [part] };
    }
    const branches = node.type === "pair" ? [visit(node.child, ""), visit(node.child, ".right")]
      : node.children.map((child) => visit(child, suffix));
    const hosts = branches.flatMap((branch) => branch.hosts);
    const relief = branches.flatMap((branch) => branch.relief);
    if (!hosts.length || !relief.length) return { hosts, relief };
    for (const name of hosts) {
      let parts = details.get(name);
      if (!parts) details.set(name, parts = new Set());
      for (const part of relief) parts.add(part);
    }
    return { hosts, relief: [] };
  }
  visit(assembly, "");

  const participants = new Map<number, Set<string>>();
  const include = (v: number, index: number): void => {
    let parts = participants.get(v);
    if (!parts) participants.set(v, parts = new Set());
    const name = names[index]!;
    if (parts.has(name)) return;
    parts.add(name);
    for (const part of details.get(name) ?? []) parts.add(part);
  };
  for (const v of trims) include(v, owners[v]!);
  for (const v of webs) include(v, owners[v]!);
  for (const { sites } of bands) {
    for (let i: number = 0; i < sites.length; ++i) {
      const line = sites[i]!;
      const adjacent = new Set<number>();
      for (let k: number = -1; k <= 1; ++k)
        for (const id of sites[(i + k + sites.length) % sites.length]!) adjacent.add(owners[id]!);
      for (const v of line) for (const index of adjacent) include(v, index);
    }
  }
  return {
    participants,
    includeNeighbour(v: number, u: number): void {
      if (participants.has(v)) include(v, owners[u]!);
    },
  };
}
