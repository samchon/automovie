import type { ILoftComposition } from "../loft-solid/ILoftComposition";

/**
 * Single-pass preorder index of a loft composition tree.
 *
 * Captures part occurrences, blend radii, and parent links once so callers can query
 * per-pair sides, join radii, and per-key walks in O(depth) without rebuilding full
 * L x L matrices or re-traversing the composition.
 */
export interface ILoftTreeIndex {
  readonly parts: readonly ILoftComposition.IPart[];
  readonly radii: readonly number[];
  readonly nodeTypes: readonly ("union" | "difference")[];
  readonly nodeParent: Int32Array;
  readonly nodeChildSlot: Int32Array;
  readonly nodeDepth: Int32Array;
  readonly leafParent: Int32Array;
  readonly leafChildSlot: Int32Array;
  readonly leafDepth: Int32Array;
  /** Side of `other` on which `one` shows: -1 within a base from which `one` is subtracted, 1 otherwise. */
  readonly side: (one: number, other: number) => 1 | -1;
  /** Blend radius of the lowest common ancestor of occurrences `one` and `other`. */
  readonly joinWidth: (one: number, other: number) => number;
}

/** Build a single-pass preorder index for a composition tree. */
export function prepareLoftTreeIndex(tree: ILoftComposition): ILoftTreeIndex {
  const parts: ILoftComposition.IPart[] = [];
  const radii: number[] = [];
  const nodeTypes: ("union" | "difference")[] = [];
  const nodeParents: number[] = [];
  const nodeChildSlots: number[] = [];
  const nodeDepths: number[] = [];
  const leafParents: number[] = [];
  const leafChildSlots: number[] = [];
  const leafDepths: number[] = [];

  (function visit(
    node: ILoftComposition,
    parent: number,
    slot: number,
    depth: number,
  ): void {
    if (node.type === "part") {
      parts.push(node);
      leafParents.push(parent);
      leafChildSlots.push(slot);
      leafDepths.push(depth);
      return;
    }
    const id: number = nodeTypes.length;
    nodeTypes.push(node.type);
    radii.push(node.radius);
    nodeParents.push(parent);
    nodeChildSlots.push(slot);
    nodeDepths.push(depth);
    const children: readonly ILoftComposition[] = node.children;
    for (let i: number = 0; i < children.length; ++i)
      visit(children[i]!, id, i, depth + 1);
  })(tree, -1, 0, 0);

  const nodeParent: Int32Array = Int32Array.from(nodeParents);
  const nodeChildSlot: Int32Array = Int32Array.from(nodeChildSlots);
  const nodeDepth: Int32Array = Int32Array.from(nodeDepths);
  const leafParent: Int32Array = Int32Array.from(leafParents);
  const leafChildSlot: Int32Array = Int32Array.from(leafChildSlots);
  const leafDepth: Int32Array = Int32Array.from(leafDepths);

  const side = (one: number, other: number): 1 | -1 => {
    let aNode: number = leafParent[one]!;
    let aDepth: number = leafDepth[one]!;
    let bNode: number = leafParent[other]!;
    let bSlot: number = leafChildSlot[other]!;
    let bDepth: number = leafDepth[other]!;
    while (aDepth > bDepth) {
      aNode = nodeParent[aNode]!;
      --aDepth;
    }
    while (bDepth > aDepth) {
      bSlot = nodeChildSlot[bNode]!;
      bNode = nodeParent[bNode]!;
      --bDepth;
    }
    while (aNode !== bNode) {
      aNode = nodeParent[aNode]!;
      bSlot = nodeChildSlot[bNode]!;
      bNode = nodeParent[bNode]!;
    }
    return nodeTypes[aNode] === "difference" && bSlot === 0 ? -1 : 1;
  };

  const joinWidth = (one: number, other: number): number => {
    let aNode: number = leafParent[one]!;
    let aDepth: number = leafDepth[one]!;
    let bNode: number = leafParent[other]!;
    let bDepth: number = leafDepth[other]!;
    while (aDepth > bDepth) {
      aNode = nodeParent[aNode]!;
      --aDepth;
    }
    while (bDepth > aDepth) {
      bNode = nodeParent[bNode]!;
      --bDepth;
    }
    while (aNode !== bNode) {
      aNode = nodeParent[aNode]!;
      bNode = nodeParent[bNode]!;
    }
    return radii[aNode]!;
  };

  return {
    parts,
    radii,
    nodeTypes,
    nodeParent,
    nodeChildSlot,
    nodeDepth,
    leafParent,
    leafChildSlot,
    leafDepth,
    side,
    joinWidth,
  };
}
