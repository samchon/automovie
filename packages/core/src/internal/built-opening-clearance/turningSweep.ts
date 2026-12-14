import type {
  IAutoMovieMovablePanel,
  IAutoMoviePlanarPoint,
  IAutoMovieTravelMotionRevolute,
  IAutoMovieVector3,
} from "@automovie/interface";

import { determinantOfRows } from "../matrix/matrix3/determinantOfRows";
import { transformDirection } from "../matrix/matrix4/transformDirection";
import { transformPoint } from "../matrix/matrix4/transformPoint";
import { normalize } from "../vectors/vector3/normalize";
import { AXIS_TOLERANCE } from "./AXIS_TOLERANCE";
import type { ILeaf } from "./ILeaf";
import type { IPiece } from "./IPiece";
import type { Sweep } from "./Sweep";
import { circleCrossings } from "./circleCrossings";
import { leafAtRest } from "./leafAtRest";
import { nearestRest } from "./nearestRest";
import { planMinus } from "./planMinus";
import { planPoint } from "./planPoint";
import { planTurn } from "./planTurn";
import { polygonsMeet } from "./polygonsMeet";
import { rangesMeet } from "./rangesMeet";
import { similarity } from "./similarity";

/*
 * The exact sweep of a revolute panel about a vertical world axis, or null when
 * the axis leans or the frame is not a similarity.
 *
 * Under a similarity `M`, a turn `t` about the local axis is a turn about the
 * world axis `M a` by `t`, or by `-t` when `M` mirrors. With `phi(u, v)` the
 * turn about world +Y taking plan vector `u` to `v`, a leaf point at `u` from
 * the pivot reaches `v` at travel `sense * phi(u, v)`, where `sense` is the
 * sign of the world axis's height times the sign of `M`'s determinant.
 */
export function turningSweep(
  base: readonly number[],
  panel: IAutoMovieMovablePanel,
  motion: IAutoMovieTravelMotionRevolute,
): Sweep | null {
  if (!similarity(base)) return null;
  const axis: IAutoMovieVector3 = normalize(
    transformDirection(base, motion.axis),
  );
  if (Math.hypot(axis.x, axis.z) > AXIS_TOLERANCE) return null;
  const sense: number = Math.sign(axis.y) * Math.sign(
    determinantOfRows([
      [base[0]!, base[4]!, base[8]!],
      [base[1]!, base[5]!, base[9]!],
      [base[2]!, base[6]!, base[10]!],
    ]),
  );
  const pivot: IAutoMoviePlanarPoint = planPoint(
    transformPoint(base, motion.pivot),
  );
  const leaf: ILeaf = leafAtRest(base, panel);
  const { min, max } = motion;
  return (piece: IPiece): number | null => {
    if (!rangesMeet(leaf, piece)) return null;
    if (polygonsMeet(leaf.polygon, piece.hull)) return 0;
    const angles: number[] = [];
    // A leaf vertex at radius r crosses a hull edge.
    for (const vertex of leaf.polygon) {
      const from: IAutoMoviePlanarPoint = planMinus(vertex, pivot);
      for (const crossing of circleCrossings(
        pivot,
        Math.hypot(from.x, from.y),
        piece.hull,
      ))
        angles.push(sense * planTurn(from, planMinus(crossing, pivot)));
    }
    // A hull vertex at radius r, seen from the leaf, crosses a leaf edge.
    for (const vertex of piece.hull) {
      const to: IAutoMoviePlanarPoint = planMinus(vertex, pivot);
      for (const crossing of circleCrossings(
        pivot,
        Math.hypot(to.x, to.y),
        leaf.polygon,
      ))
        angles.push(sense * planTurn(planMinus(crossing, pivot), to));
    }
    const travels: number[] = [];
    for (const angle of angles) {
      const first: number = Math.ceil((min - angle) / (2 * Math.PI));
      const last: number = Math.floor((max - angle) / (2 * Math.PI));
      for (let step: number = first; step <= last; ++step)
        travels.push(angle + step * 2 * Math.PI);
    }
    return nearestRest(travels);
  };
}
