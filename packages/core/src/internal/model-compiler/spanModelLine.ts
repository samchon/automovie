import type { IAutoMovieVector3 } from "@automovie/interface";

import { addScaled } from "../vectors/vector3/addScaled";
import { normalize } from "../vectors/vector3/normalize";
import { subtract } from "../vectors/vector3/subtract";

/**
 * Both ends of a taut line, with what it runs on beyond the points that hold
 * it.
 *
 * @param overhangs Metres beyond `from` and beyond `to`.
 */
export function spanModelLine(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  overhangs: readonly [from: number, to: number],
): [from: IAutoMovieVector3, to: IAutoMovieVector3] {
  if (overhangs[0] === 0 && overhangs[1] === 0) return [from, to];
  const along: IAutoMovieVector3 = normalize(subtract(to, from));
  return [
    addScaled(from, along, -overhangs[0]),
    addScaled(to, along, overhangs[1]),
  ];
}
