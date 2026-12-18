import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieCoreMotionPath } from "../../motion/trajectory/AutoMovieCoreMotionPath";
import type { IOrientedBox } from "../mesh-separation/IOrientedBox";
import { orientBox } from "../mesh-separation/orientBox";
import { separateBoxes } from "../mesh-separation/separateBoxes";
import { boxCorners } from "../vectors/vector3/boxCorners";
import { length } from "../vectors/vector3/length";
import type { IPlacedPath } from "./IPlacedPath";
import { prepareLeafTravel } from "./prepareLeafTravel";

/**
 * Finds a place on a path where a carried box overlaps a standing one, or proves
 * that there is none.
 *
 * Reads the boxes at the middle of a stretch. Where the axis that parts them
 * there has more room than any point of the carried box can travel along it, the
 * whole stretch is clear, and otherwise its halves are read: the conservative
 * advancement of Mirtich 1996 and FCL `ae86ecde`
 * (`conservative_advancement_func_matrix-inl.h`, BSD-3-Clause), by halving in
 * place of advancing because the question is whether, and not when.
 *
 * @param path The path that carries the box in its frame.
 * @param bounds The box in that frame, metres.
 * @param standing The box that stands.
 * @param touch Greatest overlap that counts as a touch, metres; above zero.
 * @returns The distance and the depth there, metres, or `null` for a path that
 *   is clear over its whole length.
 */
export function findPathOverlap(
  path: IPlacedPath,
  bounds: { min: IAutoMovieVector3; max: IAutoMovieVector3 },
  standing: IOrientedBox,
  touch: number,
): { distance: number; depth: number } | null {
  const lever: number = Math.max(
    ...boxCorners(bounds.min, bounds.max).map(length),
  );
  for (const { leaf, sample } of path.placed) {
    const travel = prepareLeafTravel(path, leaf);
    const cubic = path.bake.cubics[leaf.segment]!;
    const stretches: [number, number][] = [[leaf.low, leaf.high]];
    while (stretches.length !== 0) {
      const [low, high]: [number, number] = stretches.pop()!;
      const middle: number = (low + high) / 2;
      const distance: number = leaf.from + cubic.length(leaf.low, middle);
      const at: AutoMovieCoreMotionPath.ISample = sample(middle, distance);
      const { gap, axis } = separateBoxes(
        orientBox(bounds, at.point, at.rotation),
        standing,
      );
      if (gap < -touch) return { distance, depth: -gap };
      if (
        // No number lies between the two ends.
        middle === low ||
        middle === high ||
        travel(middle, (high - low) / 2, axis, lever) <= gap + touch
      )
        continue;
      stretches.push([middle, high], [low, middle]);
    }
  }
  return null;
}
