import type {
  IAutoMovieRigJointBall,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryVector3 as V } from "../../math/algebra/AutoMovieGeometryVector3";
import { atan2Binary64, hypotBinary64 } from "../binary64/binary64Operations";
import { RAD2DEG } from "../rotation/quaternion/RAD2DEG";
import { positiveModulo } from "../scalar-arithmetic/scalarArithmetic/positiveModulo";
import type { IBorderPlace } from "./IBorderPlace";
import type { IBorderRow } from "./IBorderRow";
import type { ISwingBounds } from "./ISwingBounds";
import type { ISwingShare } from "./ISwingShare";
import type { ISwungAxis } from "./ISwungAxis";
import { placeAtBorder } from "./placeAtBorder";
import { readBorderRow } from "./readBorderRow";
import { swingAxis } from "./swingAxis";
import { swingHalf } from "./swingHalf";

/**
 * How far a swing of a ball lies on the way to its border, and how that changes.
 *
 * Without a measured border it is `hypot(x / a, y / b)` with the bounds on the side of `x` and
 * of `y`, so the border is a quarter of an ellipse between two neighbouring bounds. A measured
 * one gives the angle from its pole over the greatest angle at the same azimuth. The bounds of
 * both values alone hold beside either border.
 *
 * @param bounds What `x` and `y` may be alone at this pose. A measured border does not read them.
 * @param x Swing about `side`, degrees.
 * @param y Swing about `axis` cross `side`, degrees.
 */
export function swingOf(
  ball: IAutoMovieRigJointBall,
  bounds: ISwingBounds,
  x: number,
  y: number,
): ISwingShare {
  if (ball.border === undefined) {
    const [a, b]: readonly [number, number] = swingHalf(bounds, x, y);
    // A bound of 0 leaves no room on its side. It keeps the value there by itself.
    const [first, second]: readonly [number, number] = [
      a > 0 ? x / a : 0,
      b > 0 ? y / b : 0,
    ];
    const share: number = hypotBinary64(first, second);
    return {
      share,
      angle: hypotBinary64(x, y),
      azimuth: positiveModulo(atan2Binary64(y, x) * RAD2DEG, 360),
      slopes: share === 0
        ? []
        : [
            {
              x: a > 0 ? first / share / a : 0,
              y: b > 0 ? second / share / b : 0,
            },
          ],
      dent: false,
      between: null,
    };
  }
  const { pole, from, rows } = ball.border;
  const { direction, byX, byY }: ISwungAxis = swingAxis(ball, x, y);
  const { along, first, second, out, angle, azimuth }: IBorderPlace = placeAtBorder(
    ball.border,
    direction,
  );
  const { most, slopes, between }: IBorderRow = readBorderRow(rows, azimuth);
  const share: number = angle / most;
  const across: IAutoMovieVector3 = V.cross(pole, from);
  /** A radian of angle over a radian of the swing is a degree over a degree, and so with the azimuth. */
  const change = (by: IAutoMovieVector3, slope: number): number => {
    const [toFirst, toSecond]: readonly [number, number] = [
      V.dot(by, from),
      V.dot(by, across),
    ];
    const angles: number = (along *
      (first * toFirst +
      second * toSecond)) / out -
      out * V.dot(by, pole);
    const azimuths: number = (first * toSecond - second * toFirst) / out / out;
    return (angles - share * slope * azimuths) / most;
  };
  return {
    share,
    angle,
    azimuth,
    between,
    slopes: out === 0
      ? []
      : slopes.map(
          (slope): ISwingShare.ISlope => ({
            x: change(byX, slope),
            y: change(byY, slope),
          }),
        ),
    dent: slopes.length > 1 && slopes[1]! > slopes[0]!,
  };
}
