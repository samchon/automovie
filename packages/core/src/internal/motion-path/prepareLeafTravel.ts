import type { IAutoMovieVector3 } from "@automovie/interface";

import { boundShortestArcTurn } from "../motion-bounds/boundShortestArcTurn";
import { DEG2RAD } from "../rotation/quaternion/DEG2RAD";
import { addScaled } from "../vectors/vector3/addScaled";
import { dot } from "../vectors/vector3/dot";
import { length } from "../vectors/vector3/length";
import { scale } from "../vectors/vector3/scale";
import type { IPlacedPath } from "./IPlacedPath";
import type { IPathLeaf as IBakeMotionPathPathLeaf } from "./bake-motion-path/IPathLeaf";
import type { IPreparedCubic as IBakeMotionPathPreparedCubic } from "./bake-motion-path/IPreparedCubic";

/**
 * Bounds how far along an axis a point fixed in the path's frame moves while the
 * frame runs over part of one leaf.
 *
 * Adds the origin's travel to the turn times the lever, as FCL `ae86ecde`
 * (`tbv_motion_bound_visitor-inl.h`, BSD-3-Clause) does. A cubic's second
 * derivative is linear, so its two ends bound it: Taylor's remainder then bounds
 * the origin, and the cone that the first derivative keeps to bounds the
 * tangent. The frame is the shortest arc from the leaf's first tangent, whose
 * turn `boundShortestArcTurn` bounds, rolled by the tilt.
 *
 * @param path The path.
 * @param leaf One of its leaves.
 * @returns A reader of the bound, metres, over the parameters within `reach` of
 *   `u`, for an axis of unit length and points within `lever` metres of the
 *   origin.
 */
export function prepareLeafTravel(
  path: IPlacedPath,
  leaf: IBakeMotionPathPathLeaf,
): (
  u: number,
  reach: number,
  axis: IAutoMovieVector3,
  lever: number,
) => number {
  const cubic: IBakeMotionPathPreparedCubic = path.bake.cubics[leaf.segment]!;
  const [from, to]: readonly [number, number] = path.tilts[leaf.segment]!;
  const tilt: number = Math.abs(to - from) * DEG2RAD;
  const twist: number = Math.abs(path.twistPerMetre) * DEG2RAD;
  return (u, reach, axis, lever): number => {
    const velocity: IAutoMovieVector3 = cubic.first(u);
    const speed: number = length(velocity);
    const tangent: IAutoMovieVector3 = scale(velocity, 1 / speed);
    const bends: readonly IAutoMovieVector3[] = [
      cubic.second(u - reach),
      cubic.second(u + reach),
    ];
    const most = (read: (bend: IAutoMovieVector3) => number): number =>
      Math.max(read(bends[0]!), read(bends[1]!));
    const change: number = most(length) * reach;
    const shift: number =
      Math.abs(dot(velocity, axis)) * reach +
      (most((bend): number => Math.abs(dot(bend, axis))) * reach * reach) / 2;
    const aside: number =
      most((bend): number =>
        length(addScaled(bend, tangent, -dot(bend, tangent))),
      ) * reach;
    const carried: number | undefined =
      speed > change
        ? boundShortestArcTurn(
            leaf.tangent,
            tangent,
            0,
            Math.atan2(aside, speed - change),
          )
        : undefined;
    const turn: number =
      carried === undefined
        ? Math.PI
        : Math.min(
            Math.PI,
            carried + (tilt + twist * (speed + change)) * reach,
          );
    return shift + 2 * lever * Math.sin(turn / 2);
  };
}
