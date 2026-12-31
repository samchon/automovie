import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IAutoMovieViewJointedPath } from "../../../geometry/solid/IAutoMovieViewJointedPath";
import { writeSineCosine } from "../../binary64/binary64Operations";
import { FULL_TURN_COEFFS } from "./FULL_TURN_COEFFS";
import { integrateTurnRotation } from "./integrateTurnRotation";

/**
 * Integrate one admitted turn's tangent over an arclength from its start.
 *
 * By linearity of Rodrigues' rotation formula, the 3D integral collapses to
 * `length * v_par + cosine * v_perp + sine * (axis x tangent)`. Over a full
 * turn of at most one revolution, odd symmetry of `s(u) - 1/2` leaves a power
 * series with a single sine/cosine evaluation. A length past the middle of such
 * a turn is that whole less the rest, which the same symmetry measures backward
 * from the end. So the quadrature of `integrateTurnRotation` covers at most half
 * the turn. Both readings are accurate to rounding, so the path stays C2 where
 * they meet at the middle.
 */
export function integrate(
  tangent: AutoMovieVector3Tuple,
  turn: IAutoMovieViewJointedPath.ITurn,
  length: number,
): AutoMovieVector3Tuple {
  const tx: number = tangent[0];
  const ty: number = tangent[1];
  const tz: number = tangent[2];
  const { axis, angle, half }: IAutoMovieViewJointedPath.ITurn = turn;
  if (length === 0) return [0, 0, 0];
  if (angle === 0) return [tx * length, ty * length, tz * length];
  const ax: number = axis[0];
  const ay: number = axis[1];
  const az: number = axis[2];
  const px: number = ay * tz - az * ty;
  const py: number = az * tx - ax * tz;
  const pz: number = ax * ty - ay * tx;
  const projection: number = ax * tx + ay * ty + az * tz;
  const vx: number = tx - projection * ax;
  const vy: number = ty - projection * ay;
  const vz: number = tz - projection * az;
  const span: number = 2 * half;
  const rest: number = span - length;

  const [cosine, sine]: readonly [number, number] =
    rest < length && Math.abs(angle) <= 2 * Math.PI
      ? integrateFromEnd(angle, half, rest)
      : integrateTurnRotation(angle, half, length);
  const along: number = length * projection;
  return [
    along * ax + cosine * vx + sine * px,
    along * ay + cosine * vy + sine * py,
    along * az + cosine * vz + sine * pz,
  ];
}

/** Integrate the cosine and sine over a whole turn less the rest before its end. */
function integrateFromEnd(
  angle: number,
  half: number,
  rest: number,
): readonly [cosine: number, sine: number] {
  const a2: number = angle * angle;
  let series: number = FULL_TURN_COEFFS[FULL_TURN_COEFFS.length - 1]!;
  for (let k: number = FULL_TURN_COEFFS.length - 2; k >= 0; --k)
    series = series * a2 + FULL_TURN_COEFFS[k]!;
  const middle: Float64Array = new Float64Array(2);
  writeSineCosine(0.5 * angle, middle, 0);
  const s: number = middle[0]!;
  const c: number = middle[1]!;
  const whole: number = 2 * half * series;
  if (rest === 0) return [whole * c, whole * s];
  // The angle left before the end mirrors the angle made after the start.
  const [cosine, sine]: readonly [number, number] = integrateTurnRotation(angle, half, rest);
  const endCosine: number = c * c - s * s;
  const endSine: number = 2 * s * c;
  return [
    whole * c - (endCosine * cosine + endSine * sine),
    whole * s - (endSine * cosine - endCosine * sine),
  ];
}
