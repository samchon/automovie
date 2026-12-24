import type { AutoMovieVector2Tuple } from "@automovie/interface";

import type { IAutoMovieViewChain } from "../../../geometry/loft/IAutoMovieViewChain";

/** Read an arc's point at a parameter in `[0, 1]`, in chart millimetres. */
export function evaluate(
  arc: IAutoMovieViewChain.IArc,
  t: number,
): AutoMovieVector2Tuple {
  const s: number = 1 - t;
  const b0: number = s * s;
  const b1: number = 2 * arc.weight * s * t;
  const b2: number = t * t;
  const den: number = b0 + b1 + b2;
  return [
    (b0 * arc.start[0] + b1 * arc.control[0] + b2 * arc.end[0]) / den,
    (b0 * arc.start[1] + b1 * arc.control[1] + b2 * arc.end[1]) / den,
  ];
}
