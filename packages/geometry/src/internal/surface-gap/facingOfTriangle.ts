import type { IAutoMovieVector3 } from "@automovie/interface";

import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { cross } from "../vectors/vector3/cross";
import { length } from "../vectors/vector3/length";
import { scale } from "../vectors/vector3/scale";
import { subtract } from "../vectors/vector3/subtract";

/** Sine at the first corner below which rounding decides where a triangle looks. */
const FLAT: number = powerOfTwo(-26);

/**
 * Give the unit normal of a triangle on the side from which its corners run counterclockwise.
 *
 * @returns `null` for a triangle so slim that rounding decides it.
 */
export function facingOfTriangle(corners: readonly number[]): IAutoMovieVector3 | null {
  const [a, b, c]: readonly IAutoMovieVector3[] = [0, 3, 6].map(
    (at) => ({ x: corners[at]!, y: corners[at + 1]!, z: corners[at + 2]! }),
  );
  const [one, two]: readonly IAutoMovieVector3[] = [subtract(b!, a!), subtract(c!, a!)];
  const facing: IAutoMovieVector3 = cross(scale(one!, 1 / length(one!)), scale(two!, 1 / length(two!)));
  const sine: number = length(facing);
  return sine >= FLAT ? scale(facing, 1 / sine) : null;
}
