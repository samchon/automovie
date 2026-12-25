import type {
  IAutoMovieRigJointBall,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryVector3 as V } from "../../math/algebra/AutoMovieGeometryVector3";
import {
  atan2Binary64,
  cosBinary64,
  hypotBinary64,
  sinBinary64,
} from "../binary64/binary64Operations";
import { DEG2RAD } from "../rotation/quaternion/DEG2RAD";
import type { IBorderPlace } from "./IBorderPlace";
import type { ISwingBounds } from "./ISwingBounds";
import type { ISwingShare } from "./ISwingShare";
import { placeAtBorder } from "./placeAtBorder";
import { readBorderRow } from "./readBorderRow";
import { swingAxis } from "./swingAxis";
import { swingOf } from "./swingOf";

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
  const { share }: ISwingShare = swingOf(ball, bounds, x, y);
  if (share <= 1) return [x, y];
  const { border } = ball;
  if (border === undefined) return [x / share, y / share];
  const { first, second, out, azimuth }: IBorderPlace = placeAtBorder(
    border,
    swingAxis(ball, x, y).direction,
  );
  const angle: number = readBorderRow(border.rows, azimuth).most * DEG2RAD;
  // Opposite to the pole every way back is as long, and the azimuth 0 is taken.
  const [toFirst, toSecond]: readonly [number, number] = out === 0
    ? [1, 0]
    : [first / out, second / out];
  const outward: IAutoMovieVector3 = V.addScaled(
    V.scale(border.from, toFirst),
    V.cross(border.pole, border.from),
    toSecond,
  );
  return swingToward(
    ball,
    V.addScaled(
      V.scale(border.pole, cosBinary64(angle)),
      outward,
      sinBinary64(angle),
    ),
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
  direction: IAutoMovieVector3,
  x: number,
  y: number,
): readonly [number, number] {
  const [first, second]: readonly [number, number] = [
    -V.dot(direction, V.cross(axis, side)),
    V.dot(direction, side),
  ];
  const out: number = hypotBinary64(first, second);
  const along: number = V.dot(direction, axis);
  if (out > 0) {
    const scale: number = atan2Binary64(out, along) / DEG2RAD / out;
    return [first * scale, second * scale];
  }
  if (along >= 0) return [0, 0];
  const size: number = hypotBinary64(x, y);
  return size === 0 ? [180, 0] : [(180 * x) / size, (180 * y) / size];
}
