import type { IAutoMovieHeightRule } from "@automovie/interface";

import {
  type IMotionKeyFraction,
  addMotionKeyFractions,
  compareMotionKeyFractions,
  multiplyMotionKeyFractions,
  roundMotionKeyFraction,
  subtractMotionKeyFractions,
  toMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import { exactPlaneHeight } from "../surface-ground/exactPlaneHeight";

export function groundHeightRange(
  source: IAutoMovieHeightRule.IPlane | IAutoMovieHeightRule.IShaped,
  corners: readonly IAutoMovieHeightRule.IBedCorner[],
): { readonly min: number; readonly max: number } {
  const { originHeight, slopeX, slopeZ } = source.kind === "plane" ? source : source.base;
  if (source.kind === "plane" && slopeX === 0 && slopeZ === 0 && corners.length)
    return { min: originHeight, max: originHeight };

  let min: number = Infinity;
  let max: number = -Infinity;
  if (source.kind === "shaped") {
    for (const line of source.lines ?? []) include(line.heights);
    if (source.grid) include(source.grid.heights);
  }
  function include(heights: readonly number[]): void {
    for (const h of heights) {
      min = Math.min(min, h);
      max = Math.max(max, h);
    }
  }
  let low: IMotionKeyFraction | null = min === Infinity ? null : toMotionKeyFraction(min);
  let high: IMotionKeyFraction | null = max === -Infinity ? null : toMotionKeyFraction(max);
  for (const { x, z } of corners) {
    const y = exactPlaneHeight(originHeight, slopeX, slopeZ, x, z);
    if (low === null || compareMotionKeyFractions(y, low) < 0) low = y;
    if (high === null || compareMotionKeyFractions(y, high) > 0) high = y;
  }
  if (low === null || high === null) return { min: 0, max: 0 };
  if (source.kind === "shaped" && source.noise) {
    const span = multiplyMotionKeyFractions(toMotionKeyFraction(Math.SQRT2), toMotionKeyFraction(Math.abs(source.noise.amplitude)));
    low = subtractMotionKeyFractions(low, span);
    high = addMotionKeyFractions(high, span);
  }
  return { min: roundMotionKeyFraction(low, -1), max: roundMotionKeyFraction(high, 1) };
}
