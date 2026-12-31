import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IAutoMovieContourLoftCurves64 } from "../../../geometry/curve/IAutoMovieContourLoftCurves64";
import { controls } from "./controls";
import { samePlace } from "./samePlace";

/** Leave out the leaves that stay in one place, or all but the first if none moves. */
export function keepMovingLeaves(
  leaves: IAutoMovieContourLoftCurves64.ILeaf[],
): IAutoMovieContourLoftCurves64.ILeaf[] {
  const moving: IAutoMovieContourLoftCurves64.ILeaf[] = leaves.filter(
    (leaf: IAutoMovieContourLoftCurves64.ILeaf): boolean => {
      const net: AutoMovieVector3Tuple[] = controls(leaf);
      return net.some(
        (point: AutoMovieVector3Tuple): boolean => !samePlace(net[0]!, point),
      );
    },
  );
  return moving.length ? moving : leaves.slice(0, 1);
}
