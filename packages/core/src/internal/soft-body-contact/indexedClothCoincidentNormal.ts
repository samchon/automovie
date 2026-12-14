import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import { cross as crossVector3 } from "../vectors/vector3/cross";
import { length as lengthVector3 } from "../vectors/vector3/length";
import { scale as scaleVector3 } from "../vectors/vector3/scale";
import { subtract as subtractVector3 } from "../vectors/vector3/subtract";

/** A separating direction for coincident closest points. */
export function indexedClothCoincidentNormal(
  a: Vector,
  b: Vector,
  c: Vector,
  d: Vector,
  split: 1 | 2,
  relative: Vector,
): Vector {
  const speed: number = lengthVector3(relative);
  if (speed > 0) return scaleVector3(relative, -1 / speed);
  const direction: Vector =
    split === 1
      ? crossVector3(subtractVector3(c, b), subtractVector3(d, b))
      : crossVector3(subtractVector3(b, a), subtractVector3(d, c));
  const length: number = lengthVector3(direction);
  return length > 0
    ? scaleVector3(direction, 1 / length)
    : { x: 1, y: 0, z: 0 };
}
