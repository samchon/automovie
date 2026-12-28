import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IMassCourse } from "./IMassCourse";
import type { IMassStretch } from "./IMassStretch";
import type { IMassWant } from "./IMassWant";

/**
 * Tell from where a mass has to leave its contacts to pass all places that are wanted of it in one flight.
 *
 * Nothing acts on it aside there, so its level way is a straight line of the time. Its speed alone
 * brings it to one place. Two of them, as at both ends of a contact that lasts in the air, also say
 * where it leaves. The contacts still decide how near to that they bear it.
 *
 * Along each direction the two strongest places at different seconds count, and the weaker one gives
 * the departure its rank.
 *
 * @param near Rounding of a second.
 */
export function wantDepartures(
  { stretches, wants, base }: Pick<IMassCourse, "stretches" | "wants" | "base">,
  near: number,
): readonly IMassWant[] {
  if (base) return [];
  const found: IMassWant[] = [];
  for (let first: number = 1; first < stretches.length; ++first) {
    if (!fliesAlone(stretches[first]!) || stretches[first - 1]!.law !== "borne") continue;
    const { begin }: IMassStretch = stretches[first]!;
    let last: number = first;
    while (last + 1 < stretches.length && fliesAlone(stretches[last + 1]!) && !joinsOrPushes(stretches[last + 1]!))
      ++last;
    const { end }: IMassStretch = stretches[last]!;
    const rows = wants
      .filter(({ second }) => second - begin > near && end - second > near)
      .flatMap(({ along, ...one }) => along.map((asked) => ({ ...one, ...asked })))
      .filter(({ direction }) => Math.abs(direction.y) < ASIDE)
      .sort((a, b) => a.rank - b.rank);
    const met: Vector[] = [];
    for (const [index, one] of rows.entries()) {
      if (met.some((other) => isParallel(other, one.direction))) continue;
      const other = rows.slice(index + 1).find((next) =>
        Math.abs(next.second - one.second) > near && isParallel(next.direction, one.direction),
      );
      if (!other) continue;
      met.push(one.direction);
      const rate: number = (Math.sign(V.dot(other.direction, one.direction)) * other.place - one.place) /
        (other.second - one.second);
      found.push({
        second: begin,
        rank: other.rank,
        weight: Math.min(one.weight, other.weight),
        along: [{
          direction: one.direction,
          place: one.place - rate * (one.second - begin),
        }],
      });
    }
    first = last;
  }
  return found;
}

/** Whether only the weight moves a mass. */
function fliesAlone({ law, source: { applied } }: IMassStretch): boolean {
  return law === "free" && applied.length === 0;
}

function joinsOrPushes({ joins, pushes }: IMassStretch): boolean {
  return joins.length > 0 || pushes.length > 0;
}

function isParallel(one: Vector, other: Vector): boolean {
  return Math.abs(V.dot(one, other)) > 1 - ASIDE;
}

/** Part of a direction below which it says nothing of the height or of another direction. */
const ASIDE: number = 1e-6;
