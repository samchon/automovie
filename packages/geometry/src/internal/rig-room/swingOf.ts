import type { IAutoMovieRigJointBall } from "@automovie/interface";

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

const EMPTY_SLOPES: readonly ISwingShare.ISlope[] = [];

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
    const a: number = x >= 0 ? bounds.x.most : -bounds.x.least;
    const b: number = y >= 0 ? bounds.y.most : -bounds.y.least;
    // A bound of 0 leaves no room on its side. It keeps the value there by itself.
    const first: number = a > 0 ? x / a : 0;
    const second: number = b > 0 ? y / b : 0;
    const share: number = hypotBinary64(first, second);
    return {
      share,
      angle: hypotBinary64(x, y),
      azimuth: positiveModulo(atan2Binary64(y, x) * RAD2DEG, 360),
      slopes: share === 0
        ? EMPTY_SLOPES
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
  let outSlopes: readonly ISwingShare.ISlope[] = EMPTY_SLOPES;
  if (out !== 0) {
    const px: number = pole.x;
    const py: number = pole.y;
    const pz: number = pole.z;
    const fx: number = from.x;
    const fy: number = from.y;
    const fz: number = from.z;
    const ax: number = py * fz - pz * fy;
    const ay: number = pz * fx - px * fz;
    const az: number = px * fy - py * fx;

    const toFirstX: number = byX.x * fx + byX.y * fy + byX.z * fz;
    const toSecondX: number = byX.x * ax + byX.y * ay + byX.z * az;
    const anglesX: number =
      (along * (first * toFirstX + second * toSecondX)) / out -
      out * (byX.x * px + byX.y * py + byX.z * pz);
    const azimuthsX: number = (first * toSecondX -
      second * toFirstX) /
      out /
      out;

    const toFirstY: number = byY.x * fx + byY.y * fy + byY.z * fz;
    const toSecondY: number = byY.x * ax + byY.y * ay + byY.z * az;
    const anglesY: number =
      (along * (first * toFirstY + second * toSecondY)) / out -
      out * (byY.x * px + byY.y * py + byY.z * pz);
    const azimuthsY: number = (first * toSecondY -
      second * toFirstY) /
      out /
      out;

    const built: ISwingShare.ISlope[] = new Array<ISwingShare.ISlope>(
      slopes.length,
    );
    for (let i: number = 0; i < slopes.length; ++i) {
      const slope: number = slopes[i]!;
      built[i] = {
        x: (anglesX - share * slope * azimuthsX) / most,
        y: (anglesY - share * slope * azimuthsY) / most,
      };
    }
    outSlopes = built;
  }
  return {
    share,
    angle,
    azimuth,
    between,
    slopes: outSlopes,
    dent: slopes.length > 1 && slopes[1]! > slopes[0]!,
  };
}
