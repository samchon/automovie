import type {
  IAutoMovieMotionWarp,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAxisScale } from "./IAxisScale";

/**
 * The per-axis scale that maps a path's travel from its opening point to its
 * landing point onto the travel to a goal, in world axes. An axis along
 * which the path travels less than a millimetre cannot be scaled; it keeps a
 * factor of 1 and is reported as left to a displacement (`rest`).
 */
export function warpScale(
  opening: IAutoMovieVector3,
  landing: IAutoMovieVector3,
  goal: IAutoMovieVector3,
): IAutoMovieMotionWarp.IScale {
  function axis(o: number, l: number, g: number): IAxisScale {
    const travel: number = l - o;
    return Math.abs(travel) < 1e-3
      ? { factor: 1, rest: g - l }
      : { factor: (g - o) / travel, rest: 0 };
  }
  const x: IAxisScale = axis(opening.x, landing.x, goal.x);
  const y: IAxisScale = axis(opening.y, landing.y, goal.y);
  const z: IAxisScale = axis(opening.z, landing.z, goal.z);
  return {
    factors: { x: x.factor, y: y.factor, z: z.factor },
    rest: { x: x.rest, y: y.rest, z: z.rest },
  };
}
