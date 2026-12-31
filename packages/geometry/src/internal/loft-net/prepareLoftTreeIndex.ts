import type { ILoftComposition } from "../loft-solid/ILoftComposition";
import type { ILoftTreeIndex } from "./ILoftTreeIndex";

/** Build a single-pass preorder index for a composition tree. */
export function prepareLoftTreeIndex(tree: ILoftComposition): ILoftTreeIndex {
  const parts: ILoftComposition.IPart[] = [];
  const radii: number[] = [];
  const nodeTypes: ("union" | "difference")[] = [];
  const nodeParents: number[] = [];
  const nodeChildSlots: number[] = [];
  const ends: number[] = [];
  const jumps: number[] = [];
  const depths: number[] = [];
  const leafParents: number[] = [];
  const leafChildSlots: number[] = [];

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
      return;
    }
    const id: number = nodeTypes.length;
    nodeTypes.push(node.type);
    radii.push(node.radius);
    nodeParents.push(parent);
    nodeChildSlots.push(slot);
    depths.push(depth);
    // Merge two equal preceding jumps and this edge into one jump.
    // Spans are 1, 3, 7, ... . On a path, taking a whole span advances
    // to an equal or larger span, splitting it exposes its two halves.
    const first = parent < 0 ? id : jumps[parent]!;
    const second = parent < 0 ? id : jumps[first]!;
    jumps.push(parent < 0 || depth - 1 - (depths[first]!) === depths[first]! - depths[second]!
      ? second : parent);
    const children: readonly ILoftComposition[] = node.children;
    for (let i: number = 0; i < children.length; ++i)
      visit(children[i]!, id, i, depth + 1);
    ends[id] = parts.length;
  })(tree, -1, 0, 0);

  const nodeParent: Int32Array = Int32Array.from(nodeParents);
  const nodeChildSlot: Int32Array = Int32Array.from(nodeChildSlots);
  const end = Int32Array.from(ends);
  const jump = Int32Array.from(jumps);
  const leafParent: Int32Array = Int32Array.from(leafParents);
  const leafChildSlot: Int32Array = Int32Array.from(leafChildSlots);

  // Leaves of a subtree are consecutive. Starting at the earlier one,
  // stop just below the first ancestor whose range contains the later
  // one. A jump that would cross the boundary costs one parent step,
  // then the shorter spans are available. Siblings need no climb.
  function branch(parent: number, last: number): number {
    if (parent < 0 || end[parent]! > last) return -1;
    let node = parent;
    for (;;) {
      const up = nodeParent[node]!;
      if (end[up]! > last) return node;
      const skip = jump[node]!;
      node = end[skip]! > last ? up : skip;
    }
  }

  // The side and the join width of a pair meet at one ancestor. Climb to it once.
  const count: number = parts.length;
  const branches: Map<number, number> = new Map();
  const below = (first: number, last: number): number => {
    const key: number = first * count + last;
    let child: number | undefined = branches.get(key);
    if (child === undefined)
      branches.set(key, child = branch(leafParent[first]!, last));
    return child;
  };

  const side = (one: number, other: number): 1 | -1 => {
    // Only the earlier occurrence can belong to child zero.
    if (one < other) return 1;
    const parent = leafParent[other]!;
    const child = below(other, one);
    const node = child < 0 ? parent : nodeParent[child]!;
    if (nodeTypes[node] !== "difference") return 1;
    const slot = child < 0 ? leafChildSlot[other] : nodeChildSlot[child];
    return slot === 0 ? -1 : 1;
  };

  const joinWidth = (one: number, other: number): number => {
    const first: number = Math.min(one, other);
    const parent = leafParent[first]!;
    const child = below(first, Math.max(one, other));
    return radii[child < 0 ? parent : nodeParent[child]!]!;
  };

  return {
    parts,
    radii,
    nodeTypes,
    nodeParent,
    nodeChildSlot,
    leafParent,
    leafChildSlot,
    side,
    joinWidth,
  };
}
