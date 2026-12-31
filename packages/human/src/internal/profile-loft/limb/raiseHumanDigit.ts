import {
  AutoMovieGeometryIllinois,
  AutoMovieGeometryUnitStepOperations,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { turnHumanSection } from "./turnHumanSection";

/** Directions round a section from which its middle is read. */
const TURNS: readonly number[] = Array.from({ length: 12 }, (_, i) => 30 * i);
/**
 * Let a digit rise out of the skin of its hand or foot. Where its band begins
 * it lies wholly under that skin, and from the end of the band on it has its
 * own. A digit that began over the skin would stand on it as a step.
 *
 * The buried end closes round from the section that lies under the skin. An end that closed first
 * and was pressed under the skin then would have an edge where the skin runs back on itself.
 *
 * @param base Skin of the hand or the foot without its digits.
 * @returns The digit with the skin that it has beside that base.
 */
export function raiseHumanDigit(
  digit: IHumanLimbTube,
  base: IHumanLimbTube,
): IHumanLimbTube {
  const { band, crest, depth, round = [] } = digit.reach;
  if (!band) return digit;
  const { from, to } = base.reach;
  // The base goes on as it is before its end closes round, so a digit beyond it does not count as standing out.
  const last: number = Math.min(
    to,
    ...(base.reach.round ?? []).filter((end) => end.to > end.from).map((end) => end.from),
  );
  const burial = depth * digit.girdle;
  const back = crest
    ? leadBack(digit, base, last, crest, burial)
    : undefined;
  // The closing section of the foot crosses each metatarsal at a different
  // place. Keep the dorsal overlap until that crossing, even on a short toe.
  // ESTIMATE: release it over at least a quarter of the remaining crest.
  const release = back && crest
    ? Math.max(band.to, back.start + (crest.to - back.start) / 4)
    : band.to;
  const supports: readonly number[] | undefined = back
    ? [...(digit.supports ?? []), back.start, release] : digit.supports;
  /** Share of its way under the skin of the base that a section has gone. */
  const under = (place: number): number => {
    const t = (place - band.from) / (band.to - band.from);
    if (band.middleSlope === undefined) return 1 - AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, 1, t);
    // Mirror two cubic Hermite spans. At either end the slope is zero.
    // At u = 1/2 the exposed share is 1/2 and its derivative is one.
    const u = Math.max(0, Math.min(t, 1 - t));
    const share = 4 * u * u * (1 - u);
    return t < 0.5 ? 1 - share : share;
  };
  let first: ReturnType<IHumanLimbTube["frame"]> | undefined;
  const press = (
    point: AutoMovieVector3Tuple,
    share: number,
    dorsal: number = 0,
  ): AutoMovieVector3Tuple => {
    if (share <= 0 && dorsal <= 0) return point;
    let beside = base.placeOf(point);
    if (beside === null) {
      first ??= base.frame(from);
      beside = AutoMovieGeometrySolidVector.dot(first.along, AutoMovieGeometrySolidVector.sub(point, first.origin)) < 0 ? from : last;
    }
    const level: number = Math.min(last, beside);
    // What lies deeper already stays: near the axis of the base the ways in meet, and the digit would run through itself.
    const gap = base.over(point, level);
    const sink = share * Math.max(0, gap + burial);
    // A fractional dive leaves (1 - share) of a positive gap exposed.
    // ESTIMATE: cover that gap before the cap, with half the root depth in reserve.
    // The toe still leaves the web at its own sides and keeps its sole.
    const extra = dorsal > 0 ? dorsal * Math.max(0, gap + burial / 2 - sink) : 0;
    if (sink === 0 && extra === 0) return point;
    const out = base.bearing(point, level).out;
    const down = sink + extra;
    if (base.offset) return base.offset(point, AutoMovieGeometrySolidVector.scale(out, -down));
    return [point[0] - out[0] * down, point[1] - out[1] * down, point[2] - out[2] * down];
  };
  const bare = (place: number, direction: number): AutoMovieVector3Tuple => {
    const share = under(place);
    const skin = digit.at(place, direction);
    if (!back || place >= Math.max(release, crest!.to)) return press(skin, share);
    const up = Math.max(0, turnHumanSection(direction).sin);
    if (up === 0) return press(skin, share);
    const point = back.lift(skin, place, up);
    if (place >= release || burial <= 0) return press(point, share);
    const cover = 1 - AutoMovieGeometryUnitStepOperations.smoothstepBetween(back.start, release, place);
    return press(point, share, up * up * cover);
  };
  const root: number | undefined = round.find((end) => end.to < end.from)?.from;
  if (root === undefined) return { ...digit, supports, at: bare };
  // Every closing section draws the same pressed root at its own scale.
  // Its twelve centre bearings also occur on the sections themselves.
  const points = new Map<number, AutoMovieVector3Tuple>();
  const atRoot = (direction: number): AutoMovieVector3Tuple => {
    const point = points.get(direction);
    if (point) return point;
    const drawn = bare(root, direction);
    points.set(direction, drawn);
    return drawn;
  };
  const span = (place: number): number => AutoMovieGeometrySolidVector.distance(
    digit.at(place, 0),
    digit.at(place, 180),
  );
  let origin: AutoMovieVector3Tuple | undefined;
  let middle: AutoMovieVector3Tuple | undefined;
  let whole: number | undefined;
  let row: { place: number; centre: AutoMovieVector3Tuple; scale: number; share: number } | undefined;
  /** What the section at the root still lacks of its way under the skin. */
  const left: number = 1 - under(root);
  return {
    ...digit,
    supports,
    at: (place, direction) => {
      if (place > root) return bare(place, direction);
      if (place === root) return atRoot(direction);
      middle ??= AutoMovieGeometrySolidVector.scale(TURNS.map(atRoot).reduce((sum, point) => AutoMovieGeometrySolidVector.add(sum, point)), 1 / TURNS.length);
      if (row?.place !== place) {
        origin ??= digit.frame(root).origin;
        whole ??= span(root);
        const way = AutoMovieGeometrySolidVector.sub(digit.frame(place).origin, origin);
        row = {
          place,
          centre: AutoMovieGeometrySolidVector.add(middle, way),
          scale: span(place) / whole,
          share: left > 0 ? 1 - (1 - under(place)) / left : 1,
        };
      }
      const start = atRoot(direction);
      const closed: AutoMovieVector3Tuple = [
        row.centre[0] + (start[0] - middle[0]) * row.scale,
        row.centre[1] + (start[1] - middle[1]) * row.scale,
        row.centre[2] + (start[2] - middle[2]) * row.scale,
      ];
      return press(closed, row.share);
    },
  };
}
/** Direction of the back of a digit, in degrees. */
const BACK: number = 90;
/** Places at which the back of a digit is compared with the end of its base. */
const PLACES: number = 28;
/** The back meets the skin of the base to this many millimetres. */
const LEVEL: number = 0.05;

const ROUNDS: number = 30;

/**
 * Carry the back of a digit from the last full section of its base.
 * Match a high crest to that section and keep a low one under the
 * closing skin. Its sides and its sole stay.
 */
function leadBack(
  digit: IHumanLimbTube, base: IHumanLimbTube, last: number, crest: NonNullable<IHumanLimbForm.IReach["crest"]>,
  burial: number,
): {
  readonly start: number;
  lift(point: AutoMovieVector3Tuple, place: number, up: number): AutoMovieVector3Tuple;
} | undefined {
  let start: number = crest.from;
  let top: AutoMovieVector3Tuple = digit.at(start, BACK);
  let bestPlace: number = base.placeOf(top) ?? base.reach.to;
  let least: number = Math.abs(bestPlace - last);
  let before: number = start;
  let previous: number = bestPlace;
  for (let i: number = 1; i <= PLACES; ++i) {
    const place: number = crest.from + (crest.to - crest.from) * i / PLACES;
    const point: AutoMovieVector3Tuple = digit.at(place, BACK);
    const onBase: number = base.placeOf(point) ?? base.reach.to;
    // Refine the first bracket on the actual lifted axis. An oblique
    // metatarsal can meet the cap between two sample stations. Use
    // physical distance along the base for the same tolerance as the
    // subsequent height fit. Keep the nearest sample on a missed ray.
    if ((previous < last) !== (onBase < last)) {
      const origin: AutoMovieVector3Tuple = base.frame(last).origin;
      const gap = (at: number): number => {
        const projected: number = base.placeOf(digit.at(at, BACK)) ?? base.reach.to;
        return Math.sign(projected - last) * AutoMovieGeometrySolidVector.distance(base.frame(projected).origin, origin);
      };
      const crossing: number | null = AutoMovieGeometryIllinois.root(gap, before, place, LEVEL, ROUNDS);
      if (crossing !== null) {
        const candidate = digit.at(crossing, BACK);
        const station = base.placeOf(candidate);
        if (station !== null && Math.abs(station - last) <= least && Math.abs(station - last) <= Math.abs(onBase - last)) {
          start = crossing;
          top = candidate;
          bestPlace = station;
          break;
        }
      }
    }
    before = place;
    previous = onBase;
    const distance: number = Math.abs(onBase - last);
    if (distance < least) {
      start = place;
      top = point;
      bestPlace = onBase;
      least = distance;
    }
    if (least === 0) break;
  }
  // A crest ending at its nearest section has no room to fall back to
  // the digit. Preserve the original skin throughout that interval.
  if (start >= crest.to) return undefined;
  // Measure the base's dorsal height at this digit's own forefoot exit rather than extrapolating to the distal cap.
  const atBase: number = Math.min(last, bestPlace);
  const { front }: ReturnType<IHumanLimbTube["frame"]> = digit.frame(start);
  // The digit and the base have independent ground slopes. Solve
  // on the same transported radial line used by the dorsal loft.
  const placeBack = (point: AutoMovieVector3Tuple, direction: AutoMovieVector3Tuple, way: number): AutoMovieVector3Tuple => {
    if (way === 0) return point;
    const delta = AutoMovieGeometrySolidVector.scale(direction, way);
    return digit.offset ? digit.offset(point, delta) : AutoMovieGeometrySolidVector.add(point, delta);
  };
  const over = (way: number): number => base.over(placeBack(top, front, way), atBase);
  // A back that stands out of the base comes down to it, by less than its own mean radius. One that passes beside the base keeps its own way.
  const [low, high]: readonly [number, number] = over(0) > 0 ? [-digit.girdle, 0] : [0, base.girdle];
  const rise: number | null = AutoMovieGeometryIllinois.root(over, low, high, LEVEL, ROUNDS);
  if (rise === null) return undefined;
  // Matching the full height where the cap starts left a raised strip
  // over the descending forefoot. ESTIMATE for all toes. Reserve one
  // root depth from a lift, at most the lift itself. Keep a descent.
  const lift = last < base.reach.to && rise > 0 ? Math.max(0, rise - burial) : rise;
  return {
    start,
    lift: (point, place, up) => {
      if (place >= crest.to || lift === 0) return point;
      const share = 1 - AutoMovieGeometryUnitStepOperations.smoothstepBetween(start, crest.to, place);
      return placeBack(point, digit.frame(place).front, lift * share * up * up);
    },
  };
}
