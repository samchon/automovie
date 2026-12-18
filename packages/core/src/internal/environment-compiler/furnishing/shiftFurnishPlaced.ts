import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import type { IEnvironmentTaken } from "../IEnvironmentTaken";
import type { IFurnishPlaced } from "./IFurnishPlaced";

/**
 * A placed piece moved along the floor, with the floor it keeps free.
 *
 * @param placed The piece.
 * @param x Metres along `+X`.
 * @param z Metres along `+Z`.
 */
export function shiftFurnishPlaced(
  placed: IFurnishPlaced,
  x: number,
  z: number,
): IFurnishPlaced {
  const { area, frame, free } = placed;
  const shift = (points: IEnvironmentTaken["area"]): IAutoMoviePlanarPoint[] =>
    points.map(
      (point): IAutoMoviePlanarPoint => ({ x: point.x + x, y: point.y + z }),
    );
  return {
    ...placed,
    frame: {
      ...frame,
      translation: {
        x: frame.translation.x + x,
        y: frame.translation.y,
        z: frame.translation.z + z,
      },
    },
    area: shift(area),
    free: free.map(
      (space): IEnvironmentTaken => ({ ...space, area: shift(space.area) }),
    ),
  };
}
