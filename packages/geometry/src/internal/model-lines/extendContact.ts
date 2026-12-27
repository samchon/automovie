import type { IAutoMovieVector3 } from "@automovie/interface";

import {
  atan2Binary64,
  cosBinary64,
  hypotBinary64,
  logBinary64,
  sinBinary64,
} from "../binary64/binary64Operations";
import {
  addScaled,
  distance,
  dot,
  length,
  normalize,
  scale,
  subtract,
} from "../vectors/vector3";
import type { IHangingContact } from "./IHangingContact";
import type { ILineContact } from "./ILineContact";
import { roundDistance } from "./roundDistance";

/**
 * Continue a taut wrap up to the tangent of a hanging stretch, counting the
 * added arc against that stretch alone. The support supplies an outward normal
 * n at Q. With n.y positive a vertical catenary leaving Q with n·t >= 0 stays
 * outside the tangent plane by convexity. On the underside gravity already
 * carries it away. A cylinder keeps the pitch of the entering tangent.
 *
 * @reference [Zhou et al., Applied Sciences 12, 7565 (2022), sections 2 and 3](https://www.mdpi.com/2076-3417/12/15/7565)
 * for the catenary boundary equations with a movable point of contact.
 */
export function extendContact(
  { point, body }: IHangingContact, end: IAutoMovieVector3, budget: number,
): ILineContact | undefined {
  if (!body) return undefined;
  const { radius, axis } = body;
  const normal: IAutoMovieVector3 = normalize(
    roundDistance(body, [point]).radial,
  );
  if (normal.y <= 0 || outside(point, normal, end, budget)) return undefined;
  const delta: IAutoMovieVector3 = subtract(end, point);
  const rise: number = axis ? dot(delta, axis) : 0;
  const flat: IAutoMovieVector3 = axis ? addScaled(delta, axis, -rise) : delta;
  const toward: IAutoMovieVector3 = addScaled(flat, normal, -dot(flat, normal));
  const run: number = length(toward);
  if (!(run > 0)) return undefined;
  const side: IAutoMovieVector3 = normalize(toward);
  const pitch: number = radius * (rise / run);
  const rate: number = hypotBinary64(radius, pitch);
  const center: IAutoMovieVector3 = addScaled(point, normal, -radius);
  // The furthest useful rotation is the first horizontal normal or
  // the entire remaining length. Never continue around the far side.
  let high: number = Math.min(atan2Binary64(normal.y, -side.y), budget / rate);
  let low: number = 0;
  let turn: number = 0;
  let to: IAutoMovieVector3 = point;
  // Bisection across at most half a turn, one halving per binary64
  // significand bit. A trial that runs out of length bounds the root too.
  for (let i: number = 0; i < 53; ++i) {
    const angle: number = (low + high) / 2;
    if (angle === high || angle === low) break;
    const n: IAutoMovieVector3 = radial(angle);
    const q: IAutoMovieVector3 = position(angle, radius, n);
    const remaining: number = budget - angle * rate;
    if (remaining < distance(q, end)) high = angle;
    else if (outside(q, n, end, remaining)) {
      to = q;
      high = angle;
      turn = angle;
    } else low = angle;
  }
  if (!turn || distance(to, point) === 0) return undefined;
  return {
    body,
    type: "contact",
    from: point,
    to,
    radius,
    turn,
    length: turn * rate,
    at: (share, r = radius) => position(turn * share, r, radial(turn * share)),
    tangent(share) {
      const angle: number = turn * share;
      const way: IAutoMovieVector3 = addScaled(
        scale(side, radius * cosBinary64(angle)),
        normal,
        -radius * sinBinary64(angle),
      );
      return normalize(axis ? addScaled(way, axis, pitch) : way);
    },
  };

  function radial(angle: number): IAutoMovieVector3 {
    return addScaled(
      scale(normal, cosBinary64(angle)),
      side,
      sinBinary64(angle),
    );
  }

  function position(
    angle: number,
    r: number,
    n: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    const q: IAutoMovieVector3 = addScaled(center, n, r);
    return axis ? addScaled(q, axis, angle * pitch) : q;
  }
}

/**
 * Test the sign of the departure tangent without solving another catenary.
 * With horizontal span D, rise H, length S, half opening h, the slope is
 * sinh(asinh(H/F) - h), where F² = S²-H² and sinh(h)/h = F/D.
 * The minimum slope allowed by the support is -n·e/n.y along horizontal
 * direction e. Evaluate sinh(h)/h at this bound using the addition rule.
 */
function outside(
  point: IAutoMovieVector3, n: IAutoMovieVector3, end: IAutoMovieVector3, budget: number,
): boolean {
  const delta: IAutoMovieVector3 = subtract(end, point);
  if (!(dot(n, delta) > 0)) return false;
  if (n.y <= 0) return true;
  const wide: number = hypotBinary64(delta.x, delta.z);
  if (!wide) return false;
  const rise: number = delta.y;
  const flat: number = Math.sqrt((budget - rise) * (budget + rise));
  if (flat <= wide) return true;
  const slope: number = (n.x * delta.x + n.z * delta.z) / (wide * n.y);
  const sinh: number = (rise * hypotBinary64(1, slope) + budget * slope) / flat;
  if (!(sinh > 0)) return false;
  const half: number = logBinary64(sinh + hypotBinary64(1, sinh));
  return wide * sinh >= flat * half;
}
