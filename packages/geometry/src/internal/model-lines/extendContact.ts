import type { IAutoMovieVector3 } from "@automovie/interface";

import {
  atan2Binary64,
  cosBinary64,
  hypotBinary64,
  logBinary64,
  sinBinary64,
} from "../binary64/binary64Operations";
import { roundingBound } from "../scalar-arithmetic/roundingBound";
import {
  addScaled,
  distance,
  dot,
  length,
  normalize,
  scale,
  subtract,
} from "../vectors/vector3";
import type { ILineContact } from "./ILineContact";
import type { IPreparedHangingContact } from "./IPreparedHangingContact";

/**
 * Continue a taut wrap up to the tangent of a hanging stretch, counting the
 * added arc against that stretch alone. The support supplies an outward normal
 * n at Q. With n.y positive a vertical catenary leaving Q with n·t >= 0 stays
 * outside the tangent plane by convexity. On the underside gravity already
 * carries it away. A cylinder keeps the pitch of the entering tangent.
 *
 * Uses safeguarded Illinois root-finding on the smooth tangency residual
 * `wide * sinh - flat * half`, stopping once the arc-length bracket lies
 * within `arcTol` (allocated from the caller's `within`). Optional prior turn
 * hints are revalidated at both bracket ends before reuse.
 *
 * @reference [Zhou et al., Applied Sciences 12, 7565 (2022), sections 2 and 3](https://www.mdpi.com/2076-3417/12/15/7565)
 * for the catenary boundary equations with a movable point of contact.
 */
export function extendContact(
  prepared: IPreparedHangingContact | null,
  end: IAutoMovieVector3,
  budget: number,
  arcTol: number,
  hintTurn?: number,
  hintMargin?: number,
): ILineContact | undefined {
  if (!prepared) return undefined;
  const { contact: { point }, body, normal, center } = prepared;
  const { radius, axis } = body;
  const atStart: IProbe = probeTangency(point, normal, end, budget);
  if (atStart.outside) return undefined;
  // The far departure may move during the solve. An incoming arc fixes the
  // great circle or the pitch of the helix, regardless of that motion.
  const delta: IAutoMovieVector3 = prepared.contact.tangent ?? subtract(end, point);
  const rise: number = axis ? dot(delta, axis) : 0;
  const flat: IAutoMovieVector3 = axis ? addScaled(delta, axis, -rise) : delta;
  const toward: IAutoMovieVector3 = addScaled(flat, normal, -dot(flat, normal));
  const run: number = length(toward);
  if (run <= 0) return undefined;
  const side: IAutoMovieVector3 = normalize(toward);
  const pitch: number = radius * (rise / run);
  const rate: number = hypotBinary64(radius, pitch);
  // The furthest useful rotation is the first horizontal normal or
  // the entire remaining length. Never continue around the far side.
  let high: number = Math.min(atan2Binary64(normal.y, -side.y), budget / rate);
  let low: number = 0;
  let fLow: number | null = atStart.residual;
  let fHigh: number | null = null;
  let turn: number = 0;
  let to: IAutoMovieVector3 = point;
  const stopArc: number = Math.max(arcTol, roundingBound(16, budget));

  // Revalidate a narrow bracket around a prior outer-step angle when supplied.
  if (
    hintTurn !== undefined &&
    hintMargin !== undefined &&
    hintTurn > 0 &&
    hintTurn < high
  ) {
    const a: number = Math.max(low, hintTurn - hintMargin);
    const b: number = Math.min(high, hintTurn + hintMargin);
    if (a > low && a < high) evalAt(a);
    if (b > low && b < high) evalAt(b);
  }

  let sideCount: number = 0;
  let lastSide: -1 | 0 | 1 = 0;
  let width: number = Infinity;
  for (let i: number = 0; i < MAX_STEPS; ++i) {
    if ((high - low) * rate <= stopArc && (turn > 0 || high * rate <= stopArc))
      break;
    // Three steps that did not halve the bracket are followed by one that does.
    let stalled: boolean = false;
    if (i % 3 === 0) {
      stalled = high - low > width / 2;
      width = high - low;
    }
    let angle: number;
    if (!stalled && fLow !== null && fHigh !== null && fHigh > fLow) {
      const weightLow: number = lastSide === 1 && sideCount >= 2 ? 0.5 : 1;
      const weightHigh: number = lastSide === -1 && sideCount >= 2 ? 0.5 : 1;
      const wLow: number = weightLow * fLow;
      const wHigh: number = weightHigh * fHigh;
      const cand: number = low - (wLow * (high - low)) / (wHigh - wLow);
      const guard: number = 0.05 * (high - low);
      angle =
        cand > low + guard && cand < high - guard
          ? cand
          : 0.5 * (low + high);
    } else {
      angle = 0.5 * (low + high);
    }
    if (angle === high || angle === low) break;
    const moved: -1 | 1 = evalAt(angle);
    if (moved === lastSide) ++sideCount;
    else {
      lastSide = moved;
      sideCount = 1;
    }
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

  function evalAt(angle: number): -1 | 1 {
    const n: IAutoMovieVector3 = radial(angle);
    const q: IAutoMovieVector3 = position(angle, radius, n);
    const remaining: number = budget - angle * rate;
    const probe: IProbe = probeTangency(q, n, end, remaining);
    if (!probe.valid) {
      high = angle;
      fHigh = null;
      return 1;
    }
    if (probe.outside) {
      to = q;
      high = angle;
      turn = angle;
      fHigh = probe.residual;
      return 1;
    }
    low = angle;
    fLow = probe.residual;
    return -1;
  }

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

/** More steps than halving every sixth time takes to the last digit of an angle. */
const MAX_STEPS: number = 512;

interface IProbe {
  readonly valid: boolean;
  readonly outside: boolean;
  readonly residual: number | null;
}

/**
 * Evaluate the sign and smooth residual of the departure tangent without solving
 * another catenary. With horizontal span D, rise H, length S, half opening h,
 * the slope is `sinh(asinh(H/F) - h)`, where `F^2 = S^2 - H^2` and `sinh(h)/h = F/D`.
 * `wide * sinh - flat * half >= 0` iff the catenary clears the tangent plane.
 */
function probeTangency(
  point: IAutoMovieVector3,
  n: IAutoMovieVector3,
  end: IAutoMovieVector3,
  budget: number,
): IProbe {
  const dx: number = end.x - point.x;
  const dy: number = end.y - point.y;
  const dz: number = end.z - point.z;
  const wide: number = hypotBinary64(dx, dz);
  const dist: number = hypotBinary64(wide, dy);
  if (budget < dist) return { valid: false, outside: false, residual: null };
  if (n.x * dx + n.y * dy + n.z * dz <= 0)
    return { valid: true, outside: false, residual: null };
  if (n.y <= 0) return { valid: true, outside: true, residual: null };
  if (wide === 0) return { valid: true, outside: false, residual: null };
  const flat: number = Math.sqrt((budget - dy) * (budget + dy));
  if (flat <= wide) return { valid: true, outside: true, residual: null };
  const slope: number = (n.x * dx + n.z * dz) / (wide * n.y);
  const sinh: number = (dy * hypotBinary64(1, slope) + budget * slope) / flat;
  if (sinh <= 0) return { valid: true, outside: false, residual: null };
  const half: number = logBinary64(sinh + hypotBinary64(1, sinh));
  const residual: number = wide * sinh - flat * half;
  return { valid: true, outside: residual >= 0, residual };
}
