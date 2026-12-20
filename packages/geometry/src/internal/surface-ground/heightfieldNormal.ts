import type { IAutoMovieVector3 } from "@automovie/interface";

import { mixGroundHeight } from "./mixGroundHeight";
import { scaledRatio } from "./scaledRatio";
import { upwardNormal } from "./upwardNormal";

/** Each bilinear partial is a linear blend of the two parallel edge slopes. */
export function heightfieldNormal(
  [a, b, c, d]: readonly [number, number, number, number],
  x: number,
  z: number,
  widthX: number,
  widthZ: number,
): IAutoMovieVector3 | null {
  const slopeX: number = widthX === 0
    ? 0
    : mixGroundHeight(b - a, d - c, z) / widthX;
  const slopeZ: number = widthZ === 0
    ? 0
    : mixGroundHeight(c - a, d - b, x) / widthZ;
  // Only a slope that overflows takes the scaled form. Opposite extreme
  // corners overflow both edge rises to Infinity, and their blend to NaN.
  if (Math.abs(slopeX) < Infinity && Math.abs(slopeZ) < Infinity)
    return upwardNormal(-slopeX, 1, -slopeZ);

  // Scale opposing extreme samples before subtraction. Then use a common
  // horizontal width factor so that even a tall, narrow cell can be normalized.
  const riseX: number = widthX === 0
    ? 0
    : mixGroundHeight(b / 2 - a / 2, d / 2 - c / 2, z);
  const riseZ: number = widthZ === 0
    ? 0
    : mixGroundHeight(c / 2 - a / 2, d / 2 - b / 2, x);
  const width: number = Math.min(
    1,
    riseX === 0 ? 1 : widthX,
    riseZ === 0 ? 1 : widthZ,
  );
  const sx: number = scaledRatio(riseX, width, widthX);
  const sz: number = scaledRatio(riseZ, width, widthZ);
  const scale: number = Math.max(Math.abs(sx), width, Math.abs(sz));
  return upwardNormal(-sx / scale, width / scale / 2, -sz / scale);
}
