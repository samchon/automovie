import { powBinary64 } from "../binary64/binary64Operations";
import type { IndexedClothFeature } from "./IndexedClothFeature";
import type { IndexedClothMoment } from "./IndexedClothMoment";
import type { IndexedClothSweptQuery } from "./IndexedClothSweptQuery";
import type { RefitIndexedClothSweptTree } from "./RefitIndexedClothSweptTree";
import { readIndexedClothFeatureBounds } from "./readIndexedClothFeatureBounds";

/**
 * Refit fixed storage at the start of each projection pass.
 *
 * FCL ae86ecde, `BVHModel::refitTree_bottomup` (BSD-3-Clause). The leaf
 * bounds snapshot the pass start, while the query box follows corrections.
 */
export function prepareIndexedClothSweptTree(
  features: readonly IndexedClothFeature[],
  gap: number,
): () => RefitIndexedClothSweptTree {
  const leaves: number = powBinary64(2, Math.ceil(Math.log2(features.length)));
  return (): RefitIndexedClothSweptTree => {
    const bounds: Float64Array<ArrayBuffer> = new Float64Array(12 * leaves);
    const candidate: Float64Array<ArrayBuffer> = new Float64Array(6);
    function overlaps(node: number): boolean {
      const base: number = 6 * node;
      for (let axis: number = 0; axis < 3; ++axis)
        if (
          candidate[axis]! > bounds[base + 3 + axis]! + gap ||
          bounds[base + axis]! > candidate[3 + axis]! + gap
        )
          return false;
      return true;
    }
    // Track the ordinal only in the subtree that straddles the first slot.
    // Read each admitted subtree left-to-right with the ordinary traversal.
    function searchFrom(
      node: number,
      span: number,
      first: number,
      search: (node: number) => void,
    ): void {
      if (!overlaps(node)) return;
      const half: number = span / 2;
      const right: number = 2 * node + 1;
      if (first < half) {
        searchFrom(2 * node, half, first, search);
        search(right);
      } else if (first === half) search(right);
      else searchFrom(right, half, first - half, search);
    }

    return (moment: IndexedClothMoment): IndexedClothSweptQuery => {
      for (let slot: number = 0; slot < leaves; ++slot)
        readIndexedClothFeatureBounds(features[slot] ?? [], moment, bounds, 6 * (leaves + slot));
      for (let node: number = leaves - 1; node > 0; --node) {
        const base: number = 6 * node;
        for (let axis: number = 0; axis < 3; ++axis) {
          bounds[base + axis] = Math.min(
            bounds[2 * base + axis]!,
            bounds[2 * base + 6 + axis]!,
          );
          bounds[base + 3 + axis] = Math.max(
            bounds[2 * base + 3 + axis]!,
            bounds[2 * base + 9 + axis]!,
          );
        }
      }

      return (
        feature: IndexedClothFeature,
        firstSlot: number,
        visit: (slot: number) => void,
      ): void => {
        readIndexedClothFeatureBounds(feature, moment, candidate, 0);
        function search(node: number): void {
          if (!overlaps(node)) return;
          if (node >= leaves) {
            const slot: number = node - leaves;
            if (slot < features.length) visit(slot);
          } else {
            search(2 * node);
            search(2 * node + 1);
          }
        }
        if (firstSlot === 0) search(1);
        else searchFrom(1, leaves, firstSlot, search);
      };
    };
  };
}
