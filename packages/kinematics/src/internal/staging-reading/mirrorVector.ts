import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IMirror } from "./IMirror";

/** The image of a place, a direction or, with `spin`, of a turn about axes. */
export function mirrorVector(
  { signs, hand }: IMirror,
  { x, y, z }: IAutoMovieVector3,
  spin: boolean,
): IAutoMovieVector3 {
  const side: number = spin ? hand : 1;
  return {
    x: side * signs.x * x,
    y: side * signs.y * y,
    z: side * signs.z * z,
  };
}
