import type { ILoftComposition } from "../loft-solid/ILoftComposition";

/**
 * Exact monotone tree-recursive lower bound on a smooth-union composition when
 * no gap fill occurs. Evaluates the exact composition tree in authored fold
 * order so nested parallel union branches accumulate their true pull, while
 * honoring any algebraically certified prefix floor before a target child.
 */
export function lowerBoundLoftUnionTree(
  node: ILoftComposition,
  leafLower: (part: ILoftComposition.IPart) => number,
  failOnActiveDifference: boolean = true,
  prefixFloor?: ReadonlyMap<
    ILoftComposition.IBlend,
    { readonly beforeChild: number; readonly floor: number }
  >,
): number {
  if (node.type === "part") return leafLower(node);
  if (node.type === "difference") {
    if (!hasActiveLeaf(node, leafLower)) return Infinity;
    return failOnActiveDifference ? -Infinity : Infinity;
  }
  const floorEntry = prefixFloor?.get(node);
  let acc: number = Infinity;
  for (let i: number = 0; i < node.children.length; ++i) {
    if (floorEntry !== undefined && i === floorEntry.beforeChild && acc < floorEntry.floor)
      acc = floorEntry.floor;
    const childVal: number = lowerBoundLoftUnionTree(
      node.children[i]!,
      leafLower,
      failOnActiveDifference,
      prefixFloor,
    );
    if (childVal === Infinity) continue;
    acc = acc === Infinity ? childVal : smoothMinLower(acc, childVal, node.radius);
    if (acc === -Infinity) return -Infinity;
  }
  return acc;
}

function hasActiveLeaf(
  node: ILoftComposition,
  leafLower: (part: ILoftComposition.IPart) => number,
): boolean {
  if (node.type === "part") return leafLower(node) < Infinity;
  for (let i: number = 0; i < node.children.length; ++i)
    if (hasActiveLeaf(node.children[i]!, leafLower)) return true;
  return false;
}

function smoothMinLower(a: number, b: number, radius: number): number {
  if (a === -Infinity || b === -Infinity) return -Infinity;
  const low: number = a <= b ? a : b;
  const apart: number = Math.abs(a - b);
  if (radius <= 0 || apart >= radius) return low;
  const h: number = 1 - apart / radius;
  return low - (h * h * h * radius) / 6;
}
