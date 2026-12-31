import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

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
 * Along each collinear horizontal direction class, wishes are solved lexicographically by rank using
 * centered weighted least squares so the departure is invariant to input order, direction sign, and
 * common world translations.
 *
 * @param near Rounding of a second.
 * @param fall Acceleration along the downward axis.
 */
export function wantDepartures(
  { stretches, wants, base }: Pick<IMassCourse, "stretches" | "wants" | "base">,
  near: number,
  fall: number,
): { readonly wants: readonly IMassWant[]; readonly departures: readonly IMassWant[] } {
  if (base || wants.length === 0) return { wants, departures: [] };
  const found: IMassWant[] = [];
  const projected = wants.slice();
  const order = wants.map(({ second }, index) => ({ second, index }))
    .sort((a, b) => a.second - b.second);
  let cursor = 0;
  const heightAt = (second: number, at: number): number | undefined => {
    let height: number | undefined;
    for (let i = at; i < order.length; ++i) {
      const want = wants[order[i]!.index]!;
      if (want.second - second > near) break;
      for (const { direction, place } of want.along) {
        if (Math.abs(direction.y) <= COLLINEAR) continue;
        if (AutoMovieGeometryMath.hypot(direction.x, direction.z) > COLLINEAR) return undefined;
        const value = place / direction.y;
        if (height !== undefined && height !== value) return undefined;
        height = value;
      }
    }
    return height;
  };
  for (let first: number = 1; first < stretches.length; ++first) {
    const takeoff: IMassStretch = stretches[first]!;
    if (
      !fliesAlone(takeoff) ||
      takeoff.joins.length > 0 ||
      stretches[first - 1]!.law !== "borne"
    )
      continue;
    const { begin }: IMassStretch = takeoff;
    let last: number = first;
    while (
      last + 1 < stretches.length &&
      fliesAlone(stretches[last + 1]!) &&
      !joinsOrPushes(stretches[last + 1]!)
    )
      ++last;
    const { end }: IMassStretch = stretches[last]!;
    const rows: IProjected[] = [];
    while (cursor < order.length && begin - order[cursor]!.second > near) ++cursor;
    const startHeight = heightAt(begin, cursor);
    while (cursor < order.length && order[cursor]!.second - begin <= near) ++cursor;
    const firstWish = cursor;
    while (cursor < order.length && end - order[cursor]!.second > near) ++cursor;
    const endHeight = heightAt(end, cursor);
    for (let i = firstWish; i < cursor; ++i) {
      const index = order[i]!.index;
      const want = wants[index]!;
      // Once both heights are stated, gravity already fixes the vertical
      // part of a tilted contact. Only the horizontal part is left to fit.
      if (startHeight !== undefined && endHeight !== undefined) {
        const dt = want.second - begin;
        const chord = (endHeight - startHeight) / (end - begin);
        const height = startHeight + dt * (chord + fall * (end - want.second) / 2);
        const speed = chord + fall * (end - want.second - dt) / 2;
        projected[index] = { ...want, along: want.along.map((asked) => {
          const { x, y, z } = asked.direction;
          const length = AutoMovieGeometryMath.hypot(x, z);
          return y === 0 || length <= COLLINEAR ? asked : {
            direction: { x: x / length, y: 0, z: z / length },
            place: (asked.place - y * height) / length,
            ...(asked.within && { within: {
              least: (asked.within.least - y * height) / length,
              most: (asked.within.most - y * height) / length,
            } }),
            ...(asked.rate === undefined ? {} : { rate: (asked.rate - y * speed) / length }),
          };
        }) };
      }
      for (const asked of projected[index]!.along) {
        if (Math.abs(asked.direction.y) > COLLINEAR) continue;
        const canon = canonicalize(asked.direction);
        rows.push({
          second: want.second,
          rank: want.rank,
          weight: want.weight,
          direction: canon.direction,
          place: canon.sign * asked.place,
        });
      }
    }
    if (rows.length === 0) {
      first = last;
      continue;
    }
    const classes: { readonly direction: IAutoMovieVector3; readonly items: IProjected[] }[] = [];
    // On a half circle the determinant orders unit vectors by angle.
    rows.sort(({ direction: a }, { direction: b }) => a.z * b.x - a.x * b.z);
    for (const row of rows) {
      const existing = classes.at(-1);
      if (existing && isCollinear(existing.direction, row.direction))
        existing.items.push(orient(row, existing.direction));
      else classes.push({ direction: row.direction, items: [row] });
    }
    const head = classes[0]!;
    const tail = classes.at(-1)!;
    if (head !== tail && isCollinear(head.direction, tail.direction)) {
      for (const row of tail.items) head.items.push(orient(row, head.direction));
      classes.pop();
    }
    for (const group of classes) {
      const departure = fitDeparture(group.direction, group.items, begin, near);
      if (departure !== null) found.push(departure);
    }
    first = last;
  }
  return { wants: projected, departures: found };
}

interface IProjected {
  readonly second: number;
  readonly rank: number;
  readonly weight: number;
  readonly direction: IAutoMovieVector3;
  readonly place: number;
}

function fitDeparture(
  direction: IAutoMovieVector3,
  items: readonly IProjected[],
  begin: number,
  near: number,
): IMassWant | null {
  const byRank = new Map<number, IProjected[]>();
  for (const row of items) {
    const bucket = byRank.get(row.rank);
    if (bucket) bucket.push(row);
    else byRank.set(row.rank, [row]);
  }
  const ranks = [...byRank.keys()].sort((a, b) => a - b);
  const primary = sortItems(byRank.get(ranks[0]!)!);
  if (primary.at(-1)!.second - primary[0]!.second > near) {
    const fitted = weightedLine(primary, begin);
    if (fitted === null) return null;
    return {
      second: begin,
      rank: ranks[0]!,
      weight: minWeight(primary),
      along: [{ direction, place: fitted }],
    };
  }
  const anchor = weightedMean(primary, begin);
  for (let i: number = 1; i < ranks.length; ++i) {
    const secondary = sortItems(byRank.get(ranks[i]!)!);
    if (!secondary.some((one) => Math.abs(one.second - (begin + anchor.tau)) > near))
      continue;
    let stt: number = 0;
    let stp: number = 0;
    for (const one of secondary) {
      const w: number = one.weight > 0 ? one.weight : 1;
      const dt: number = (one.second - begin) - anchor.tau;
      stt += w * dt * dt;
      stp += w * dt * (one.place - anchor.place);
    }
    if (stt === 0) continue;
    const rate: number = stp / stt;
    return {
      second: begin,
      rank: ranks[i]!,
      weight: Math.min(minWeight(primary), minWeight(secondary)),
      along: [{ direction, place: anchor.place - rate * anchor.tau }],
    };
  }
  return null;
}

function sortItems(items: readonly IProjected[]): readonly IProjected[] {
  return [...items].sort(
    (a, b) => a.second - b.second || a.place - b.place || a.weight - b.weight,
  );
}

function minWeight(items: readonly IProjected[]): number {
  let least: number = Infinity;
  for (const one of items) if (one.weight < least) least = one.weight;
  return least;
}

function weightedMean(
  items: readonly IProjected[],
  begin: number,
): { readonly tau: number; readonly place: number } {
  let sumW: number = 0;
  let sumT: number = 0;
  const origin = items[0]!.place;
  let sumP: number = 0;
  for (const one of items) {
    const w: number = one.weight > 0 ? one.weight : 1;
    sumW += w;
    sumT += w * (one.second - begin);
    sumP += w * (one.place - origin);
  }
  return { tau: sumT / sumW, place: origin + sumP / sumW };
}

function weightedLine(
  items: readonly IProjected[],
  begin: number,
): number | null {
  const mean = weightedMean(items, begin);
  let stt: number = 0;
  let stp: number = 0;
  for (const one of items) {
    const w: number = one.weight > 0 ? one.weight : 1;
    const dt: number = (one.second - begin) - mean.tau;
    stt += w * dt * dt;
    stp += w * dt * (one.place - mean.place);
  }
  if (stt === 0) return null;
  const rate: number = stp / stt;
  return mean.place - rate * mean.tau;
}

function canonicalize(
  direction: IAutoMovieVector3,
): { readonly direction: IAutoMovieVector3; readonly sign: 1 | -1 } {
  const sign: 1 | -1 = direction.x < 0 || (direction.x === 0 && direction.z < 0) ? -1 : 1;
  return sign > 0 ? { direction, sign } : { direction: AutoMovieGeometryVector3.scale(direction, -1), sign };
}

/** Whether only the weight moves a mass, with no external forces or airborne holds. */
function fliesAlone({ law, holders, source: { applied } }: IMassStretch): boolean {
  return law === "free" && applied.length === 0 && holders.length === 0;
}

function joinsOrPushes({ joins, pushes }: IMassStretch): boolean {
  return joins.length > 0 || pushes.length > 0;
}

/** At the cut of the half circle two adjacent directions can have opposite signs. */
function orient(row: IProjected, direction: IAutoMovieVector3): IProjected {
  return AutoMovieGeometryVector3.dot(row.direction, direction) < 0 ? { ...row, place: -row.place } : row;
}

function isCollinear(one: IAutoMovieVector3, other: IAutoMovieVector3): boolean {
  return AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.cross(one, other)) <= COLLINEAR;
}

/**
 * Sine tolerance for collinearity and horizontality, derived from unit-vector frame rotation
 * rounding (64 binary64 ulps, matching `moveCommonMasses` clock rounding).
 */
const COLLINEAR: number = 64 * Number.EPSILON;
