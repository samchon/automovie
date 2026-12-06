import type { IAutoMovieVector3 } from "@automovie/interface";
import type { IPathCubic as ICatmullRomSegmentPathCubic } from "./catmull-rom-segment/IPathCubic";

import type { AccumulateAxis } from "./AccumulateAxis";
import { prepareAccumulated } from "./prepareAccumulated";

/**
 * `(r(u) - p) . r'(u)` by ascending powers.
 */
export function prepareNormalQuintic(
  cubic: ICatmullRomSegmentPathCubic,
): (point: IAutoMovieVector3) => number[] {
  const x: AccumulateAxis = prepareAccumulated(cubic.x);
  const y: AccumulateAxis = prepareAccumulated(cubic.y);
  const z: AccumulateAxis = prepareAccumulated(cubic.z);
  return (point: IAutoMovieVector3): number[] => {
    const coefficients: number[] = [0, 0, 0, 0, 0, 0];
    x(point.x, coefficients);
    y(point.y, coefficients);
    z(point.z, coefficients);
    return coefficients;
  };
}
