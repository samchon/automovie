import type { IAutoMovieMeshQueryHierarchy } from "@automovie/interface";

import { boundMeshQueryPoint } from "../../mesh-query-hierarchy/boundMeshQueryPoint";
import type { IMeshPlace } from "../IMeshPlace";
import { prepareMeshDistance } from "../prepareMeshDistance";
import type { boxMeshSheet } from "./boxMeshSheet";

/**
 * Find the place of a surface nearest to a point. On a shared edge the
 * lower face number wins, as in the connected search. Either face gives
 * the same point but their frames may turn differently after binding.
 *
 * @param within Exclusive upper bound on squared distance.
 * @param offsets Change in half thickness from the nominal surface, by retained face.
 * @param extra Upper bound of the offsets, for spatial exclusion.
 * @param exclusiveRadius Strict unrounded distance limit before offset comparison.
 * @param rounding Squared-distance allowance when matching a direct face walk.
 */
export function findMeshPlace(
  root: IAutoMovieMeshQueryHierarchy<boxMeshSheet.IEntry>,
  indices: ArrayLike<number>,
  positions: ArrayLike<number>,
  point: readonly [number, number, number],
  within: number = Infinity,
  offsets?: Float64Array,
  extra: number = Infinity,
  rounding: number = 0,
  exclusiveRadius: number = Infinity,
): IMeshPlace | null {
  const query = prepareMeshDistance(indices, positions, ...point);
  const { weights } = query;
  let best: ReturnType<typeof query.measure> | undefined;
  let shares: [number, number, number] = [0, 0, 0];
  visit(root, boundMeshQueryPoint(root, point));
  return best ? { face: best.face, shares, distance: best.distance } : null;

  function excluded(square: number, offset: number): boolean {
    // One difference per axis, then products and two additions. A partial
    // sum from the cutoff shortcut is also a lower bound after rounding down.
    const finite = square === Infinity ? Number.MAX_VALUE : square;
    const low = square === Infinity && rounding > 0 ? 0 :
      Math.max(0, finite - (8 * Number.EPSILON * finite + 8 * Number.MIN_VALUE) - rounding);
    if (low >= within) return true;
    if (!best) return false;
    return offsets
      ? query.farther(low, offset, best.high, offsets[best.face]!)
      : low > best.high;
  }

  function visit(
    node: IAutoMovieMeshQueryHierarchy<boxMeshSheet.IEntry>,
    bound: number,
  ): void {
    if (excluded(bound, extra)) return;
    if (node.type === "branch") {
      const left: number = boundMeshQueryPoint(node.left, point);
      const right: number = boundMeshQueryPoint(node.right, point);
      if (left <= right) {
        visit(node.left, left);
        visit(node.right, right);
      } else {
        visit(node.right, right);
        visit(node.left, left);
      }
      return;
    }
    for (const entry of node.triangles) {
      const cutoff = offsets || !best ? within : best.high;
      if (excluded(boundMeshQueryPoint(entry, point, cutoff), offsets?.[entry.face] ?? 0)) continue;
      const trial = query.measure(entry.face);
      if (!query.below(trial, within) || !query.within(trial, exclusiveRadius, false)) continue;
      if (best) {
        const order = query.compare(trial, best, offsets);
        if (order > 0 || (order === 0 && trial.face >= best.face)) continue;
      }
      best = trial;
      shares = [weights[0]!, weights[1]!, weights[2]!];
    }
  }
}
