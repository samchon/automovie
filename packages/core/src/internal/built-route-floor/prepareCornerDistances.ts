import type { IAutoMovieVector3 } from "@automovie/interface";

import { horizontalDistance } from "../vectors/vector3/horizontalDistance";
import type { IBuiltRouteFloor } from "./IBuiltRouteFloor";
import { isBuiltRouteFloorSweepClear } from "./isBuiltRouteFloorSweepClear";

/** Prepare each visible corner distance once; blocked pairs stay infinite. */
export function prepareCornerDistances(
  floor: IBuiltRouteFloor,
): readonly Float64Array[] {
  return floor.corners.map((
    to: IAutoMovieVector3,
    index: number,
  ): Float64Array => {
    const row: Float64Array = new Float64Array(index);
    for (let prior: number = 0; prior < index; ++prior) {
      const from: IAutoMovieVector3 = floor.corners[prior]!;
      row[prior] = isBuiltRouteFloorSweepClear(floor, from, to)
        ? horizontalDistance(from, to)
        : Infinity;
    }
    return row;
  });
}
