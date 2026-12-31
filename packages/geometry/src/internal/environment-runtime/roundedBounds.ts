import type { IAutoMovieWorldBounds } from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";

/** Closed bounds that reach out by the rounding of their own coordinates on each axis. */
export function roundedBounds({ min, max }: IAutoMovieWorldBounds): IAutoMovieWorldBounds {
  const rounding = (low: number, high: number): number =>
    weldDistance(Math.max(Math.abs(low), Math.abs(high), high - low));
  const x: number = rounding(min.x, max.x);
  const y: number = rounding(min.y, max.y);
  const z: number = rounding(min.z, max.z);
  return {
    min: { x: min.x - x, y: min.y - y, z: min.z - z },
    max: { x: max.x + x, y: max.y + y, z: max.z + z },
  };
}
