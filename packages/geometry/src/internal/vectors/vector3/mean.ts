import type { IAutoMovieVector3 } from "@automovie/interface";

import { powerOfTwo } from "../../binary64/binary64Operations/powerOfTwo";

const DOWN: number = powerOfTwo(-64);

/** Average at least one point with equal weights. */
export function mean(
  points: readonly IAutoMovieVector3[],
): IAutoMovieVector3 {
  let x: number = 0;
  let y: number = 0;
  let z: number = 0;
  for (const point of points) {
    x += point.x;
    y += point.y;
    z += point.z;
  }
  const share: number = 1 / points.length;
  let mx: number = x * share;
  let my: number = y * share;
  let mz: number = z * share;
  if (Math.abs(x) === Infinity) {
    let sx: number = 0;
    for (const point of points) sx += point.x * DOWN;
    mx = (sx * share) / DOWN;
  }
  if (Math.abs(y) === Infinity) {
    let sy: number = 0;
    for (const point of points) sy += point.y * DOWN;
    my = (sy * share) / DOWN;
  }
  if (Math.abs(z) === Infinity) {
    let sz: number = 0;
    for (const point of points) sz += point.z * DOWN;
    mz = (sz * share) / DOWN;
  }
  return { x: mx, y: my, z: mz };
}
