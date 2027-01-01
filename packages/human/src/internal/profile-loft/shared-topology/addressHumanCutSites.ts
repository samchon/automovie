import type { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";

import type { IHumanSurfaceNet } from "../IHumanSurfaceNet";
import { areReflectedSubtrees } from "../areReflectedSubtrees";

type Node = AutoMovieGeometryLoftAssembly.INode;
type Site = NonNullable<IHumanSurfaceNet.ICut["occurrence"]>;

/**
 * Give repeated cutters separate operand names while Geometry combines the
 * sections. Keep the sketch, placement, child order and all widths intact.
 * A sketch name alone cannot distinguish the two uses of the pinna.
 */
export function addressHumanCutSites(tree: Node): {
  tree: Node;
  names: Map<string, string>;
  twins: Map<string, string>;
  occurrences: Map<string, Site | null>;
  stock: Set<string>;
} {
  const occurrences = new Map<string, Site | null>();
  const stock = new Set<string>();
  const cuts: { name: string; site: Site }[] = [];
  function visit(node: Node, path: number[], base?: number[]): void {
    if (node.type === "part") {
      if (!base) stock.add(node.name);
      else {
        const site = { stock: base, cutter: path };
        occurrences.set(node.name, occurrences.has(node.name) ? null : site);
        cuts.push({ name: node.name, site });
      }
      return;
    }
    node.children.forEach((child, i) => {
      const next = node.type === "difference" && i > 0
        ? base ? undefined : [...path, 0]
        : base;
      visit(child, [...path, i], next);
    });
  }
  visit(tree, []);
  const names = new Map<string, string>();
  const twins = new Map<string, string>();
  const keys = new Map<string, string>();
  for (const { name, site } of cuts) {
    if (occurrences.get(name) && !stock.has(name)) continue;
    const path = site.cutter.join("/");
    let key = "#" + path;
    while (stock.has(key) || occurrences.has(key)) key = "#" + key;
    keys.set(path, key);
    names.set(key, name);
    occurrences.set(key, site);
  }
  function address(node: Node, path: number[], opposite: number[]): Node {
    if (node.type === "part") {
      const key = keys.get(path.join("/"));
      if (!key) return node;
      const twin = keys.get(opposite.join("/"));
      if (twin) twins.set(key, twin);
      return { ...node, name: key };
    }
    const [a, b] = node.children;
    const paired = node.type === "union" && node.children.length === 2 &&
      (areReflectedSubtrees(a!, b!) || areReflectedSubtrees(b!, a!));
    return { ...node, children: node.children.map((child, i) =>
      address(child, [...path, i], [...opposite, paired ? 1 - i : i])) };
  }
  return { tree: keys.size ? address(tree, [], []) : tree, names, twins, occurrences, stock };
}
