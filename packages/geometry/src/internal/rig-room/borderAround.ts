import type { IAutoMovieRigJointBall } from "@automovie/interface";

import { asinBinary64, sinBinary64 } from "../binary64/binary64Operations";
import { DEG2RAD } from "../rotation/quaternion/DEG2RAD";
import { positiveModulo } from "../scalar-arithmetic/scalarArithmetic/positiveModulo";
import type { IBorderPlace } from "./IBorderPlace";
import type { IBorderRoom } from "./IBorderRoom";
import { placeAtBorder } from "./placeAtBorder";
import { readBorderRow } from "./readBorderRow";
import { swingAxis } from "./swingAxis";

/**
 * Bound where all swings near one swing lie and what the measured border allows them.
 *
 * The map from a swing to the direction of its axis makes no way longer. So the direction stays
 * in a cap around the one in the middle, as wide as the swings are away. Seen from the pole, a
 * cap that holds neither the pole nor the direction opposite to it spreads over
 * `asin(sin reach / sin angle)` of azimuth to each side (spherical law of sines for a right
 * spherical triangle tangent to the cap). Any other one can have every azimuth (`180` degrees to
 * each side, wrapped modulo `360` degrees per full turn).
 *
 * All swings lie within the border when `angle.most` is no more than `most.least`, and none does
 * when `angle.least` is more than `most.most`.
 *
 * @reference Todhunter (1886), *Spherical Trigonometry*, Ch. IV (spherical law of sines for
 *   the tangent azimuth half-width of a spherical cap; `180`° half-turn, `360`° full turn).
 * @param reach Length to which another swing differs, degrees.
 * @returns `null` for a ball without a measured border.
 */
export function borderAround(
  ball: IAutoMovieRigJointBall,
  x: number,
  y: number,
  reach: number,
): IBorderRoom | null {
  if (ball.border === undefined) return null;
  const { rows } = ball.border;
  const { angle, azimuth, out }: IBorderPlace = placeAtBorder(
    ball.border,
    swingAxis(ball, x, y).direction,
  );
  const turned: number = reach < angle && angle + reach < 180
    ? asinBinary64(Math.min(1, sinBinary64(reach * DEG2RAD) / out)) / DEG2RAD
    : 180;
  const lowEnd: number = readBorderRow(
    rows,
    positiveModulo(azimuth - turned, 360),
  ).most;
  const highEnd: number = readBorderRow(
    rows,
    positiveModulo(azimuth + turned, 360),
  ).most;
  let leastMost: number = Math.min(lowEnd, highEnd);
  let greatestMost: number = Math.max(lowEnd, highEnd);
  for (let i: number = 0; i < rows.length; ++i) {
    const row = rows[i]!;
    if (Math.abs(positiveModulo(row.at - azimuth + 180, 360) - 180) <= turned) {
      if (row.most < leastMost) leastMost = row.most;
      if (row.most > greatestMost) greatestMost = row.most;
    }
  }
  return {
    angle: {
      least: Math.max(0, angle - reach),
      most: Math.min(180, angle + reach),
    },
    most: { least: leastMost, most: greatestMost },
  };
}
