import type { IAutoMovieVector3 } from "@automovie/interface";

import { hypotBinary64 } from "../../binary64/binary64Operations/hypotBinary64";

/**
 * Enclose a ball swept from one point to another in one ball.
 *
 * The flat-ended cylinder of the same radius lies inside the swept ball.
 */
export function encloseSweptBall(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  radius: number,
): { centre: IAutoMovieVector3; radius: number } {
  const size: number = Math.max(
    Math.abs(a.x), Math.abs(a.y), Math.abs(a.z),
    Math.abs(b.x), Math.abs(b.y), Math.abs(b.z), radius,
  );
  const half: number = hypotBinary64(
    b.x / 2 - a.x / 2,
    b.y / 2 - a.y / 2,
    b.z / 2 - a.z / 2,
  );
  return {
    centre: { x: a.x / 2 + b.x / 2, y: a.y / 2 + b.y / 2, z: a.z / 2 + b.z / 2 },
    // The centre rounds by one epsilon of `size`, the half length by six and the two
    // sums by three.
    radius: half + radius + 16 * (Number.EPSILON * size + Number.MIN_VALUE),
  };
}
