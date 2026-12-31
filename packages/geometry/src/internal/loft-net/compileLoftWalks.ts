import type { ILoftComposition } from "../loft-solid/ILoftComposition";
import type { ILoftSkinNet } from "./ILoftSkinNet";
import type { ILoftTreeIndex } from "./ILoftTreeIndex";
import { prepareLoftTreeIndex } from "./prepareLoftTreeIndex";

interface IChildWalk {
  readonly slot: number;
  readonly walk: ILoftSkinNet.IWalk;
}

/** Keep the ordered operations that read a vertex's neighbours, shared by equal lists of occurrences. */
export function compileLoftWalks(
  tree: ILoftComposition,
  starts: Uint32Array,
  near: Int32Array,
  treeIndex?: ILoftTreeIndex,
) {
  const index: ILoftTreeIndex = treeIndex ?? prepareLoftTreeIndex(tree);
  const { nodeTypes, nodeParent, nodeChildSlot, leafParent, leafChildSlot } = index;
  const programs: ILoftSkinNet.IWalk[] = [];
  const known: Map<string, number> = new Map();
  const program = new Uint32Array(starts.length - 1);
  // Reusable per-key scratch indexed by preorder internal node id.
  const nodeCount: number = nodeTypes.length;
  const seenStamp: Uint32Array = new Uint32Array(nodeCount);
  const childBuckets: (IChildWalk[] | undefined)[] = new Array<undefined>(nodeCount);
  const activeNodes: number[] = [];
  let stamp: number = 0;

  for (let id: number = 0; id < program.length; ++id) {
    const parts: Int32Array = near.subarray(starts[id]!, starts[id + 1]!);
    const key: string = parts.join();
    let programIndex: number | undefined = known.get(key);
    if (programIndex === undefined) {
      let compiled: ILoftSkinNet.IWalk;
      if (nodeCount === 0) {
        // Single-leaf composition: occurrence 0 maps to its last slot in parts.
        let slot: number = 0;
        for (let i: number = 0; i < parts.length; ++i)
          if (parts[i] === 0) slot = i;
        compiled = slot;
      } else {
        ++stamp;
        activeNodes.length = 0;
        // Preserve Map.set(part, i) semantics when an occurrence appears more than once in parts.
        const slots: Map<number, number> = new Map();
        for (let i: number = 0; i < parts.length; ++i)
          slots.set(parts[i]!, i);
        for (const [occ, slot] of slots) {
          const parent: number = leafParent[occ]!;
          if (seenStamp[parent] !== stamp) {
            seenStamp[parent] = stamp;
            childBuckets[parent] = [{ slot: leafChildSlot[occ]!, walk: slot }];
            activeNodes.push(parent);
            // Register ancestors up to root.
            let ancestor: number = nodeParent[parent]!;
            while (ancestor >= 0 && seenStamp[ancestor] !== stamp) {
              seenStamp[ancestor] = stamp;
              childBuckets[ancestor] = [];
              activeNodes.push(ancestor);
              ancestor = nodeParent[ancestor]!;
            }
          } else {
            childBuckets[parent]!.push({ slot: leafChildSlot[occ]!, walk: slot });
          }
        }
        // Preorder ids strictly increase from parent to child, so descending order visits bottom-up.
        activeNodes.sort((a, b) => b - a);
        let rootWalk: ILoftSkinNet.IWalk | null = null;
        for (let i: number = 0; i < activeNodes.length; ++i) {
          const node: number = activeNodes[i]!;
          const bucket: IChildWalk[] = childBuckets[node]!;
          if (bucket.length > 1) bucket.sort((a, b) => a.slot - b.slot);
          const present: ILoftSkinNet.IWalk[] = new Array<ILoftSkinNet.IWalk>(bucket.length);
          for (let j: number = 0; j < bucket.length; ++j)
            present[j] = bucket[j]!.walk;
          const type: "union" | "difference" = nodeTypes[node]!;
          const cut: boolean = type === "difference" && bucket[0]!.slot !== 0;
          const walk: ILoftSkinNet.IWalk = present.length === 1 && !cut
            ? present[0]!
            : { type, radius: node, cut, children: present };
          const parent: number = nodeParent[node]!;
          if (parent < 0) rootWalk = walk;
          else childBuckets[parent]!.push({ slot: nodeChildSlot[node]!, walk });
        }
        compiled = rootWalk!;
      }
      programIndex = programs.push(compiled) - 1;
      known.set(key, programIndex);
    }
    program[id] = programIndex;
  }
  return { program, programs };
}
