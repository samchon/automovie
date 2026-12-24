import type { IAutoMovieRigFreedom } from "@automovie/interface";

import { partComfort } from "../motion-measuring/partComfort";
import type { IPoseProblem } from "./IPoseProblem";

/**
 * Write the comfort of one coordinate as squares and find where it is least.
 *
 * Where the cost is level over a range, the value of it that is nearest to rest counts.
 *
 * @param unit Radians or metres in one unit of the coordinate.
 * @returns `null` for a coordinate without a stated comfort.
 */
export function prepareComfort(
  freedom: IAutoMovieRigFreedom | null,
  unit: number,
): IPoseProblem.IComfort | null {
  if (freedom === null || freedom.comfort === undefined) return null;
  const parts = partComfort(freedom.comfort, freedom.rest, unit);
  let best: number = freedom.rest;
  let steepest: number = Infinity;
  for (const { least, most, origin, slope, bend } of parts) {
    const at: number = Math.min(
      Math.max(bend > 0 ? origin - slope / (2 * bend) : freedom.rest, least),
      most,
    );
    const slopes: number = Math.abs(slope + 2 * bend * (at - origin)) / unit;
    const steep: number = slopes < LEVEL ? 0 : slopes;
    if (
      steep > steepest ||
      (steep === steepest &&
      Math.abs(at - freedom.rest) >= Math.abs(best - freedom.rest))
    )
      continue;
    [best, steepest] = [at, steep];
  }
  return { parts, best };
}

/** Slope below which a cost is level, against the rounding of its rows. */
const LEVEL: number = 1e-9;
