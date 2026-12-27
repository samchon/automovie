import type { IHumanSkinNode } from "./IHumanSkinNode";

/**
 * Keep the original joins, pairs and cuts between the parts drawn for inspection.
 *
 * @returns Null where none of the parts is drawn.
 */
export function keepHumanSkinParts(node: IHumanSkinNode, drawn: ReadonlySet<string>): IHumanSkinNode | null {
  if (typeof node === "string") return drawn.has(node) ? node : null;
  if (node.type === "pair") {
    const child: IHumanSkinNode | null = keepHumanSkinParts(node.child, drawn);
    return child && { ...node, child };
  }
  const [first, ...others] = node.children.map((child) => keepHumanSkinParts(child, drawn));
  // Nothing is taken away from a part that is not drawn.
  if (node.type === "difference" && !first) return null;
  const children: IHumanSkinNode[] = [first ?? null, ...others].filter((child) => child !== null);
  return children.length > 1 ? { ...node, children } : children[0] ?? null;
}
