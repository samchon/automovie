import type { IAutoMovieRigJointBall } from "@automovie/interface";

import {
  atan2Binary64,
  cosBinary64,
  hypotBinary64,
  sinBinary64,
} from "../binary64/binary64Operations";
import { DEG2RAD } from "../rotation/quaternion/DEG2RAD";
import type { IBorderPlace } from "./IBorderPlace";
import type { ISwingBounds } from "./ISwingBounds";
import { placeAtBorder } from "./placeAtBorder";
import { readBorderRow } from "./readBorderRow";
import { swingAxis } from "./swingAxis";

/**
 * Bring a swing back onto the border of its ball when it lies beyond.
 *
 * It goes back on the great-circle arc to the pole, along which the azimuth stays constant,
 * reconstructing the boundary direction via `pole cos(theta) + outward sin(theta)` and mapping it
 * back by the inverse shortest-arc swing (`atan2(out, along)`, with antipodal half-turn `180`°
 * along the caller's swing direction). So a border of any shape is met in one place. A swing
 * within the border keeps every bit. The bounds of both values alone are left to the caller,
 * because a swing that is cut at them can lie beyond the border again.
 *
 * @reference Grassia (1998), "Practical Parameterization of Rotations Using the Exponential Map",
 *   J. Graphics Tools 3(3):29-48 (shortest-arc exponential swing parameterization; `180`° antipode).
 */
export function holdSwing(
  ball: IAutoMovieRigJointBall,
  bounds: ISwingBounds,
  x: number,
  y: number,
): readonly [x: number, y: number] {
  const { border } = ball;
  if (border === undefined) {
    const a: number = x >= 0 ? bounds.x.most : -bounds.x.least;
    const b: number = y >= 0 ? bounds.y.most : -bounds.y.least;
    const share: number = hypotBinary64(a > 0 ? x / a : 0, b > 0 ? y / b : 0);
    if (share <= 1) return [x, y];
    return [x / share, y / share];
  }
  const { first, second, out, angle: currentAngle, azimuth }: IBorderPlace =
    placeAtBorder(border, swingAxis(ball, x, y).direction);
  const most: number = readBorderRow(border.rows, azimuth).most;
  if (currentAngle / most <= 1) return [x, y];
  const angle: number = most * DEG2RAD;
  // Opposite to the pole every way back is as long, and the azimuth 0 is taken.
  const toFirst: number = out === 0 ? 1 : first / out;
  const toSecond: number = out === 0 ? 0 : second / out;
  const px: number = border.pole.x;
  const py: number = border.pole.y;
  const pz: number = border.pole.z;
  const fx: number = border.from.x;
  const fy: number = border.from.y;
  const fz: number = border.from.z;
  const ox: number = fx * toFirst + (py * fz - pz * fy) * toSecond;
  const oy: number = fy * toFirst + (pz * fx - px * fz) * toSecond;
  const oz: number = fz * toFirst + (px * fy - py * fx) * toSecond;
  const c: number = cosBinary64(angle);
  const s: number = sinBinary64(angle);
  return swingToward(
    ball,
    px * c + ox * s,
    py * c + oy * s,
    pz * c + oz * s,
    x,
    y,
  );
}

/**
 * The swing that turns the axis of a ball to a direction by the shortest way.
 *
 * @param x First value of a swing that decides which way is taken to the opposite of the axis.
 * @param y Its second value.
 */
function swingToward(
  { axis, side }: IAutoMovieRigJointBall,
  dx: number,
  dy: number,
  dz: number,
  x: number,
  y: number,
): readonly [number, number] {
  const ax: number = axis.x;
  const ay: number = axis.y;
  const az: number = axis.z;
  const sx: number = side.x;
  const sy: number = side.y;
  const sz: number = side.z;
  const first: number = -(
    dx * (ay * sz - az * sy) +
    dy * (az * sx - ax * sz) +
    dz * (ax * sy - ay * sx)
  );
  const second: number = dx * sx + dy * sy + dz * sz;
  const out: number = hypotBinary64(first, second);
  const along: number = dx * ax + dy * ay + dz * az;
  if (out > 0) {
    const scale: number = atan2Binary64(out, along) / DEG2RAD / out;
    return [first * scale, second * scale];
  }
  if (along >= 0) return [0, 0];
  const size: number = hypotBinary64(x, y);
  return size === 0 ? [180, 0] : [(180 * x) / size, (180 * y) / size];
}
