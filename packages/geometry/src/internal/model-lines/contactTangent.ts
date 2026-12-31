import type { IAutoMovieVector3 } from "@automovie/interface";

import { roundingBound } from "../scalar-arithmetic/roundingBound";
import {
  addScaled,
  cross,
  dot,
  length,
  normalize,
  scale,
  subtract,
} from "../vectors/vector3";
import type { IHangingContact } from "./IHangingContact";
import type { IHangingSpan } from "./IHangingSpan";
import { roundDistance } from "./roundDistance";

/**
 * A tilted support can obstruct every vertical departure in the chosen
 * meridian. Keep the two ends and the catenary's shape, turning its plane
 * about the chord just enough for the end tangents to clear. This is a
 * drawing constraint, not a claim of three-dimensional force equilibrium.
 *
 * For chord direction u and sag direction d, an outgoing tangent is
 * a u + b d. With fixed a,b its limiting orientations on a support normal n
 * solve n·d = -a(n·u)/b on the unit circle perpendicular to u. A feasible
 * orientation nearest the vertical one is either that one or a limit.
 */
export function contactTangent(
  start: IHangingContact, end: IHangingContact, hung: IHangingSpan,
): IHangingSpan {
  if (!start.body && !end.body) return hung;
  const u: IAutoMovieVector3 = normalize(subtract(end.point, start.point));
  const down: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };
  const d: IAutoMovieVector3 = normalize(addScaled(down, u, u.y));
  if (!length(d)) return hung;
  const limits: { n: IAutoMovieVector3; threshold: number }[] = [];
  constrain(start, hung.from);
  constrain(end, scale(hung.to, -1));
  if (accepted(d)) return hung;
  let best: IAutoMovieVector3 | undefined;
  for (const { n, threshold } of limits) {
    if (Math.abs(threshold) > 1) continue;
    const along: IAutoMovieVector3 = scale(n, threshold);
    const side: IAutoMovieVector3 = scale(
      cross(u, n),
      Math.sqrt(1 - threshold * threshold),
    );
    for (const sign of [-1, 1]) {
      const candidate: IAutoMovieVector3 = addScaled(along, side, sign);
      if (accepted(candidate) && (!best ||
        dot(candidate, d) > dot(best, d)))
        best = candidate;
    }
  }
  if (!best) return hung;
  const delta: IAutoMovieVector3 = subtract(best, d);
  let drawn: readonly IAutoMovieVector3[] | undefined;
  return {
    start: hung.start,
    end: hung.end,
    length: hung.length,
    from: addScaled(hung.from, delta, dot(hung.from, d)),
    to: addScaled(hung.to, delta, dot(hung.to, d)),
    get points(): readonly IAutoMovieVector3[] {
      drawn ??= hung.points.map((p, i, list) =>
        i === 0 || i === list.length - 1
          ? p
          : addScaled(p, delta, dot(subtract(p, start.point), d)),
      );
      return drawn;
    },
  };

  function constrain(contact: IHangingContact, way: IAutoMovieVector3): void {
    if (!contact.body) return;
    const normal: IAutoMovieVector3 = normalize(
      roundDistance(contact.body, [contact.point]).radial,
    );
    const along: number = dot(normal, u);
    const transverse: IAutoMovieVector3 = addScaled(normal, u, -along);
    const side: number = dot(way, d) * length(transverse);
    if (side > 0)
      limits.push({ n: normalize(transverse), threshold: -along * dot(way, u) / side });
  }

  function accepted(direction: IAutoMovieVector3): boolean {
    // Each unit-vector projection uses two normalizations and four dot products.
    return limits.every(
      ({ n, threshold }) => dot(n, direction) >= threshold - roundingBound(32, 1),
    );
  }
}
