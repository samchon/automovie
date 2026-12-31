import type { IAutoMovieVector3 } from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";
import type { IWallRun } from "./IWallRun";
import { wallReach } from "./wallReach";

/** Where a point of a wall lies along it once its ends are cut: one at an end follows that end. */
export function wallCorner(
  run: Pick<IWallRun, "a" | "b" | "ends" | "length">, { x, y, z }: IAutoMovieVector3,
): number {
  const [low, high]: [number, number] = wallReach(run, y, z);
  // x is measured from the wall's own end, independently of the plan origin.
  const eps: number = weldDistance(run.length);
  if (x <= eps) return low;
  if (x >= run.length - eps) return high;
  return Math.min(Math.max(x, low), high);
}
