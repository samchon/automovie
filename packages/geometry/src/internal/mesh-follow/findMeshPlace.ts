import type { IAutoMovieMeshQueryHierarchy } from "@automovie/interface";

import { boundMeshQueryPoint } from "../mesh-query-hierarchy/boundMeshQueryPoint";
import type { IMeshPlace } from "./IMeshPlace";
import type { boxMeshSheet } from "./boxMeshSheet";
import { measureMeshFace } from "./measureMeshFace";

/**
 * Find the place of a surface nearest to a point. On a shared edge the
 * lower face number wins, as in the connected search. Either face gives
 * the same point but their frames may turn differently after binding.
 *
 * @param within Exclusive upper bound on squared distance.
 * @param offsets Change in half thickness from the nominal surface, by retained face.
 * @param extra Upper bound of the offsets, for spatial exclusion.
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
): IMeshPlace | null {
  const weights: Float64Array = new Float64Array(3);
  let shares: [number, number, number] = [0, 0, 0];
  let [found, least]: [number, number] = [-1, within];
  let gap: number = Infinity;
  visit(root, boundMeshQueryPoint(root, point));
  return found < 0 ? null : { face: found, shares, distance: least };

  function visit(
    node: IAutoMovieMeshQueryHierarchy<boxMeshSheet.IEntry>,
    bound: number,
  ): void {
    if (rounding > 0) bound = bound === Infinity ? 0 : Math.max(0, bound - rounding);
    if (bound >= within || (offsets ? Math.sqrt(bound) - extra > gap : bound > least)) return;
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
      const cutoff: number = offsets ? within : least;
      let lower = boundMeshQueryPoint(entry, point, cutoff);
      if (rounding > 0) lower = lower === Infinity ? 0 : Math.max(0, lower - rounding);
      if (
        lower >= within ||
        (offsets
          ? Math.sqrt(lower) - offsets[entry.face]! > gap
          : lower > least || (lower === least && entry.face >= found))
      )
        continue;
      const distance: number = measureMeshFace(
        indices,
        positions,
        entry.face,
        ...point,
        weights,
      );
      if (distance >= within) continue;
      if (offsets) {
        const candidate: number = Math.sqrt(distance) - offsets[entry.face]!;
        if (candidate > gap || (candidate === gap &&
          entry.face >= found))
          continue;
        gap = candidate;
      } else if (distance > least || (distance === least && entry.face >= found)) continue;
      [least, found] = [distance, entry.face];
      shares = [weights[0]!, weights[1]!, weights[2]!];
    }
  }
}
