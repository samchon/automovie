import type { IAutoMovieVector3 } from "@automovie/interface";

import { hypotBinary64 } from "../../binary64/binary64Operations/hypotBinary64";
import type { INearRay } from "./INearRay";

/**
 * Whether a whole line is certain to pass outside a ball.
 *
 * The distance of the centre from the line is the length of the cross product of the
 * offset and the direction over the length of the direction. A false answer decides
 * nothing.
 */
export function missesBall(
  { from, along, fromError, alongError }: INearRay,
  centre: IAutoMovieVector3,
  radius: number,
): boolean {
  const x: number = from.x - centre.x;
  const y: number = from.y - centre.y;
  const z: number = from.z - centre.z;
  const away: number = Math.max(Math.abs(x), Math.abs(y), Math.abs(z));
  const speed: number = Math.max(Math.abs(along.x), Math.abs(along.y), Math.abs(along.z));
  // Below this size no product here overflows.
  if (Math.max(away, speed, radius) >= 1e150) return false;
  const awayError: number = fromError + Number.EPSILON * away;
  const cross: number = hypotBinary64(
    y * along.z - z * along.y,
    z * along.x - x * along.z,
    x * along.y - y * along.x,
  );
  // Each coordinate of the product carries both input errors twice. Two epsilons of
  // `away * speed` bound its own rounding, and the rest of the sixteen covers the length
  // and the comparison.
  const error: number =
    2 * (away * alongError + speed * awayError + awayError * alongError) +
    16 * (Number.EPSILON * away * speed + Number.MIN_VALUE);
  // A vector is at most sqrt(3) < 2 times as long as its greatest coordinate.
  return (
    cross - 2 * error >
    radius * (hypotBinary64(along.x, along.y, along.z) + 2 * alongError) * (1 + 16 * Number.EPSILON)
  );
}
