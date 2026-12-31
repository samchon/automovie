import type { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";

import type { IHumanSkinNode } from "../IHumanSkinNode";
import { HUMAN_FINGER_FORMS } from "../limb/HUMAN_FINGER_FORMS";
import { HUMAN_TOE_FORMS } from "../limb/HUMAN_TOE_FORMS";

type Node = IHumanSkinNode | AutoMovieGeometryLoftAssembly.INode;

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
  assembly: Node,
  names: readonly string[],
  owners: Int32Array,
  count: number,
  bands: Iterable<{ readonly sites: readonly (readonly number[])[] }>,
  trims: Iterable<number>,
  webs: Iterable<number>,
  seams: Iterable<number> = [],
  rails: Readonly<Record<string, Int32Array>> = {},
) {
  const charted = new Set<string>();
  for (let i: number = 0; i < count; ++i) charted.add(names[owners[i]!]!);
  const known = new Set(names);
  const bilateral = (name: string): boolean => name.endsWith(".right") || known.has(name + ".right");
  // A negative web is applied after the shafts have joined the palm
  // or ball. It belongs only to the two facing shafts and their parent.
  // Treating it as an ordinary relief of the whole union would offer
  // every neighbouring gap to the same projection.
  const cuts = new Map<string, { path: string; parent: string; shafts: string[] }>();
  const declared = new Set<string>();
  for (const [parent, forms] of [["arm", HUMAN_FINGER_FORMS], ["foot", HUMAN_TOE_FORMS]] as const) {
    const digits = Object.keys(forms);
    for (const suffix of ["", ".right"])
      for (let i = 1; i < digits.length; ++i) {
        const first = digits[i - 1]!, second = digits[i]!;
        cuts.set(first + "Web" + suffix, {
          path: first + ".web" + suffix, parent: parent + suffix, shafts: [first + suffix, second + suffix],
        });
      }
  }
  const details = new Map<string, Set<string>>();
  function visit(node: Node, suffix: string): ICharts {
    if (typeof node === "string" || node.type === "part") {
      const part = typeof node === "string" ? node + suffix : node.name;
      if (cuts.has(part)) {
        declared.add(part);
        return { hosts: [], relief: [] };
      }
      return charted.has(part) ? { hosts: [part], relief: [] } : { hosts: [], relief: [part] };
    }
    const branches = node.type === "pair" ? [visit(node.child, ""), visit(node.child, ".right")]
      : node.children.map((child) => visit(child, suffix));
    const hosts = branches.flatMap((branch) => branch.hosts);
    const relief = branches.flatMap((branch) => branch.relief);
    if (!hosts.length || !relief.length) return { hosts, relief };
    const unattached = new Set(relief);
    for (const name of hosts) {
      let parts = details.get(name);
      if (!parts) details.set(name, parts = new Set());
      for (const part of relief) {
        if (bilateral(name) && bilateral(part) && name.endsWith(".right") !== part.endsWith(".right")) continue;
        parts.add(part);
        unattached.delete(part);
      }
    }
    return { hosts, relief: Array.from(unattached) };
  }
  visit(assembly, "");

  const participants = new Map<number, Set<string>>();
  const gaps = new Map<number, string>();
  const interiors: Map<string, Set<string>> = new Map();
  for (const part of declared) {
    const { path, parent, shafts } = cuts.get(part)!;
    for (const shaft of [parent, ...shafts]) {
      let parts = details.get(shaft);
      if (!parts) details.set(shaft, parts = new Set());
      parts.add(part);
    }
    for (const v of rails[path] ?? []) {
      gaps.set(v, part);
      participants.set(v, new Set([parent, ...shafts, part]));
    }
  }
  // A plain interior site can land on its own stock or one of the
  // reliefs it carries. Crossing into another gridded part requires
  // actual incidence in the drawing. A nearby limb by itself supplies
  // no permission to leave this sheet.
  for (const name of charted) interiors.set(name, new Set([name, ...(details.get(name) ?? [])]));
  const include = (v: number, index: number): void => {
    let parts = participants.get(v);
    if (!parts) participants.set(v, parts = new Set());
    const name = names[index]!;
    const gap = gaps.get(v);
    if (gap && !parts.has(name)) return;
    parts.add(name);
    for (const part of details.get(name) ?? [])
      if (!gap || !cuts.has(part) || part === gap) parts.add(part);
  };
  for (const v of trims) include(v, owners[v]!);
  for (const v of webs) include(v, owners[v]!);
  for (const v of seams) include(v, owners[v]!);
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
    gaps,
    scope(v: number): ReadonlySet<string> | undefined {
      return participants.get(v) ?? interiors.get(names[owners[v]!]!);
    },
    includeNeighbour(v: number, u: number): void {
      if (!participants.has(v)) {
        if (owners[u] === owners[v]) return;
        include(v, owners[v]!);
      }
      include(v, owners[u]!);
    },
  };
}
