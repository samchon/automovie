import {
  AutoMovieGeometryIllinois,
  AutoMovieGeometryMath,
  AutoMovieGeometryPlanarHull,
  AutoMovieGeometrySolidVector,
  AutoMovieGeometryUnitStepOperations,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_MEDIAN_CORNER } from "./HUMAN_MEDIAN_CORNER";
import { HUMAN_TAPE_DIRECTIONS } from "./HUMAN_TAPE_DIRECTIONS";
import type { IHumanGirths } from "./IHumanGirths";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbSkin } from "./IHumanLimbSkin";
import { carryHumanSternum } from "./carryHumanSternum";
import type { frameHumanLimb } from "./frameHumanLimb";
import { layHumanBack } from "./layHumanBack";
import { lineHumanStations } from "./lineHumanStations";

const EXP_SCALE: number = 64;
const EXP_MAX: number = 16;
const EXP_NEG_TABLE: Float64Array = (() => {
  const n: number = EXP_MAX * EXP_SCALE + 1;
  const t: Float64Array = new Float64Array(n);
  const step: number = AutoMovieGeometryMath.exp(-1 / EXP_SCALE);
  t[0] = 1;
  for (let i: number = 1; i < n; ++i) t[i] = t[i - 1]! * step;
  return t;
})();

function fastExpNeg(x: number): number {
  if (x <= 0) return 1;
  if (x >= EXP_MAX) return 0;
  const s: number = x * EXP_SCALE;
  const k: number = s | 0;
  const r: number = (k - s) / EXP_SCALE;
  return EXP_NEG_TABLE[k]! * (1 + r * (1 + r * (0.5 + r * (1 / 6))));
}

/**
 * Carry the trunk's medians between their measured sections in the standing frame.
 *
 * A section tilts and its centre moves with the spine. A straight interpolation of its local radius
 * therefore bends the throat, even where every station meets the straight line. Intersect that line
 * with the actual plane. Below the bend take the smooth line through the heights of the landmarks,
 * including the vertebral arc that layHumanNeckBase placed on the back. The ribs between the waist
 * and the chest give a girth, not another bend in the breastbone.
 *
 * ESTIMATE: the correction fades beside the collar bones over the same angle as the median bend.
 * An upper fit made for a neck tape has no observations below its first station.
 */
export function guideHumanTrunk(
  skin: IHumanLimbSkin, { stations, reach, breast, hip }: IHumanLimbForm, frame: Frame, first: number, bust: boolean,
  body?: Partial<IHumanGirths>, backArc?: layHumanBack.IArc,
): IHumanLimbSkin {
  const notch = stations.find((s) => s.corner === "front")?.place;
  const nape = stations.find((s) => s.corner === "behind")?.place;
  const tip = reach.tip;
  if (
    notch === undefined ||
    nape === undefined ||
    tip === undefined ||
    tip <= Math.max(notch, nape)
  )
    return skin;
  const chest = stations.find((s) => s.section === "chest")?.place;
  const waist = stations.find((s) => s.section === "waist")?.place;
  const from = stations[first]!.place;
  if (chest === undefined || waist === undefined || from > notch) return skin;

  // Only a fitted minimum needs its tape slope preserved. Leave the
  // two adjacent measured sections and both median curves untouched.
  const level = hip && from <= hip.highHip && waist > hip.highHip &&
    (body?.waistCircumference === undefined || body.underbustCircumference === undefined ||
      body.waistCircumference < body.underbustCircumference);
  const rib = level ? stations.find((s) => !s.alone && s.place > waist)?.place ?? chest : waist;
  let balance: readonly [front: number, back: number] | undefined;
  const guide = (sign: number, corner: number, places: readonly number[]) => {
    const direction: number = sign * 90;
    const distance = (place: number): number => skin.middle(place)[1] +
      sign * skin.radius(place, direction);
    const landmark = (place: number): Point => {
      const { origin, front } = frame(place);
      return AutoMovieGeometrySolidVector.add(origin, AutoMovieGeometrySolidVector.scale(front, distance(place)));
    };
    const base = landmark(corner);
    // A second spline through the sampled spine can turn upright at
    // the nearest station instead of the apex of the measured arc.
    const spine = sign < 0 && body?.sex && from <= waist
      ? layHumanBack(frame, frame(waist).origin[1], base, backArc?.measurements ?? body as layHumanBack.IBody, backArc)
      : undefined;
    const line = AutoMovieGeometrySolidVector.sub(landmark(tip), base);
    const knots = places.filter((place) => from <= place && place < corner);
    const points = [...knots.map(landmark), base];
    const heights = points.map((p) => p[1]);
    const ordered = knots.length > 0 &&
      heights.every((y, i) => !i || y > heights[i - 1]!);
    const lower = !ordered
      ? undefined
      : sign > 0 && points.length === 3
        ? breastbone(points)
        : lineHumanStations(
            heights,
            points.map((p) => p[2]),
          );
    let last: number | undefined;
    let lift: number = 0;
    let returned: number | undefined;
    let slope: number | undefined;
    const offset = (place: number): number => {
      if (place === corner || place === tip) return 0;
      if (place < waist) {
        if (!lower || !hip || from > hip.highHip || place <= hip.highHip || knots[0] !== waist) return 0;
        // The guide meets the fitted waist in position. Carry its change
        // in slope into the unmeasured span below, leaving the high hip
        // and both of its tangents alone. Only this span needs the slope.
        if (slope === undefined) {
          const step = Math.min(0.001, (corner - waist) / 4);
          slope = (4 * offset(waist + step) - offset(waist + 2 * step)) / (2 * step);
        }
        const share = (place - hip.highHip) / (waist - hip.highHip);
        return (place - waist) * slope * share * share;
      }
      const { origin, front, along } = frame(place);
      if (place > corner) {
        const across: number = AutoMovieGeometrySolidVector.dot(line, along);
        if (across > 0) {
          const point = AutoMovieGeometrySolidVector.add(
            base,
            AutoMovieGeometrySolidVector.scale(line, -frame.ahead(base, place) / across),
          );
          return AutoMovieGeometrySolidVector.dot(front, AutoMovieGeometrySolidVector.sub(point, origin)) - distance(place);
        }
      } else if (lower && place > knots[0]!) {
        const rear = spine?.(place);
        if (rear !== undefined) return rear - distance(place);
        // Level sections meet the curve at their own height. Inclined ones need the intersection.
        if (front[1] === 0)
          return (lower(origin[1]) -
          origin[2]) / front[2] -
          distance(place);
        const point = (height: number): Point => [0, height, lower(height)];
        const height = AutoMovieGeometryIllinois.root(
          (y) => frame.ahead(point(y), place),
          heights[0]!,
          base[1],
          SECTION_PLANE_MARGIN,
          40,
        );
        if (height !== null)
          return AutoMovieGeometrySolidVector.dot(front, AutoMovieGeometrySolidVector.sub(point(height), origin)) -
          distance(place);
      }
      return 0;
    };
    return (place: number, turn: number): number => {
      const off = AutoMovieGeometryMath.shortestDegrees(turn - direction) /
        HUMAN_MEDIAN_CORNER.width;
      if (Math.abs(off) > 4) return 0;
      if (last !== place) {
        last = place;
        lift = sign * offset(place);
        // The arc of the back and the straight nape meet at
        // cervicale but usually with different slopes. Applying
        // both offsets in full cuts through the tangent round
        // already present in the cross sections. Keep that
        // tangent at their measured point and blend back to the
        // guides over the round itself. The sternum is unchanged.
        if (sign < 0 && lift !== 0) {
          const apart = Math.abs(place - corner);
          if (apart < HUMAN_MEDIAN_CORNER.way)
            lift *= AutoMovieGeometryUnitStepOperations.smoothstep(apart / HUMAN_MEDIAN_CORNER.way);
        }
        returned = undefined;
      }
      if (lift === 0) return 0;
      const raised = lift * fastExpNeg(off * off);
      if (!level || place >= rib || off === 0) return raised;
      if (returned === undefined) {
        balance ??= waistBalance(skin, waist);
        const t = Math.max(0, (place - waist) / (rib - waist));
        returned = lift * balance[sign > 0 ? 0 : 1] * (1 - t * t * (3 - 2 * t));
      }
      const u = Math.abs(off) / 4;
      const wing = u * (1 - u);
      return raised - returned * wing * wing;
    };
  };
  const front = guide(
    1,
    notch,
    bust && breast ? [waist, breast.place] : [waist, chest],
  );
  const back = guide(
    -1,
    nape,
    stations.flatMap(({ place, median }) =>
      place >= waist && typeof median?.behind === "number" ? [place] : [],
    ),
  );
  const sternum = breast && bust && from <= breast.place
    ? carryHumanSternum(skin, breast, stations)
    : undefined;
  return {
    ...(skin.ribs && { ribs: skin.ribs }),
    ...(skin.mound && { mound: skin.mound }),
    middle: hip && from <= hip.seat ? seatOf(skin, hip, frame) : skin.middle,
    radius: (place, turn) => skin.radius(place, turn) + front(place, turn) + back(place, turn) - (sternum?.(place, turn) ?? 0),
  };
}
type Frame = ReturnType<typeof frameHumanLimb>;

type Point = AutoMovieVector3Tuple;

const waistHull = AutoMovieGeometryPlanarHull.prepareVertices("x", "z");

/**
 * Moving a vertex along a ray changes the tape by the projections of
 * its two incident unit edges onto that ray. Only hull vertices count.
 * Balance each median's Gaussian against a quartic with zero value and
 * slope at the median and both ends. Use the drawing's five-degree grid
 * once. The reflected side closes the tape across the spinal hollow.
 */
function waistBalance(skin: IHumanLimbSkin, waist: number): readonly [number, number] {
  type Ray = { x: number; z: number; side: number; front: number; turn: number };
  const rays: Ray[] = [];
  for (let turn = -90; turn <= 90; turn += 5) {
    const { cos: side, sin: front } = HUMAN_TAPE_DIRECTIONS[(360 + turn) % 360]!;
    const radius = skin.radius(waist, turn);
    const x = radius * side;
    const z = radius * front;
    rays.push({ x, z, side, front, turn });
    if (Math.abs(turn) < 90) rays.push({ x: -x, z, side: -side, front, turn });
  }
  const ring = waistHull(rays);
  const front = { lift: 0, wing: 0 };
  const back = { lift: 0, wing: 0 };
  for (let i = 0; i < ring.length; ++i) {
    const point = ring[i]!;
    const off = (90 - Math.abs(point.turn)) / HUMAN_MEDIAN_CORNER.width;
    if (off >= 4) continue;
    const projection = (other: Ray): number => {
      const x = point.x - other.x;
      const z = point.z - other.z;
      return (x * point.side + z * point.front) / AutoMovieGeometryMath.hypot(x, z);
    };
    const slope = projection(ring[(i + 1) % ring.length]!) + projection(ring[(i + ring.length - 1) % ring.length]!);
    const weight = point.turn > 0 ? front : back;
    const u = off / 4;
    const wing = u * (1 - u);
    weight.lift += slope * AutoMovieGeometryMath.exp(-off * off);
    weight.wing += slope * wing * wing;
  }
  return [front.wing > 0 ? front.lift / front.wing : 0, back.wing > 0 ? back.lift / back.wing : 0];
}

export namespace guideHumanTrunk {
  /**
   * Fit the hollow between the two pectorals before the chest is taped. The depth caliper
   * rests on the muscles. Where putting the breastbone there too would require a sharper
   * bend than the standing guide can make, let the muscles carry more of the depth.
   */
  export function sternum(
    mark: IHumanLimbForm.ISwelling, waist: Point, chest: Point, notch: Point, radius: number, breadth: number,
  ): IHumanLimbForm.ISwelling {
    const span = notch[1] - waist[1];
    const rise = chest[1] - waist[1];
    if (!(rise > 0 && rise < span && span * TURN < Math.PI && radius > 0 && breadth > 0)) return mark;
    const first = (chest[2] - waist[2]) / rise;
    const next = (notch[2] - chest[2]) / (span - rise);
    // A parabola through all three points already has room for the turn.
    if (2 * (first - next) <= span * TURN) return mark;
    // Integrate tan(a - TURN * y) from the waist. Both endpoints determine tan(a).
    const angle = TURN * span;
    const tangent = (AutoMovieGeometryMath.exp(TURN * (notch[2] - waist[2])) - AutoMovieGeometryMath.cos(angle)) / AutoMovieGeometryMath.sin(angle);
    const along = TURN * rise;
    const room = AutoMovieGeometryMath.cos(along) + tangent * AutoMovieGeometryMath.sin(along);
    if (room <= 0) return mark;
    const excess = chest[2] - waist[2] - AutoMovieGeometryMath.log(room) / TURN;
    if (excess <= 0) return mark;
    // ESTIMATE: the sternum occupies a fifth of the distance between the acromia.
    // A tenth of the mean rib radius uses the whole layer available to the fold.
    const share = Math.min(1, 10 * excess / radius);
    const width = Math.min(mark.width, breadth / (10 * radius) * 180 / Math.PI);
    return { ...mark, width: mark.width + share * (width - mark.width), height: mark.height + share * (1 - mark.height) };
  }
}

/**
 * The seat is the most posterior support, not the centre of its section.
 * Mirroring the fitted radii alone leaves a slope from the cleft, flank
 * and adjacent tissue. Carry the whole level section along the sagittal
 * axis so neither its tape nor either calliper changes. A Hermite term
 * cancels that slope at the seat and vanishes at the neighbouring levels.
 */
function seatOf(skin: IHumanLimbSkin, { seat, highHip, crotch }: IHumanLimbForm.IHip, frame: Frame): IHumanLimbSkin["middle"] {
  const span = highHip - seat;
  if (span <= 0 || seat <= crotch) return skin.middle;
  let shift: ((place: number) => number) | undefined;
  return (place) => {
    const point = skin.middle(place);
    if (place <= crotch || place >= highHip || place === seat) return point;
    shift ??= seatShift(skin, frame, seat, span, crotch);
    return [point[0], point[1] + shift(place) / frame(place).front[2]];
  };
}

/** The neck and bust fits never read a section between the two hip landmarks. */
function seatShift(skin: IHumanLimbSkin, frame: Frame, seat: number, span: number, crotch: number): (place: number) => number {
  const support = (t: number): number => {
    const place = seat + t * span;
    const { origin, front } = frame(place);
    let rear = 0;
    for (let turn = -90; turn < 0; ++turn)
      rear = Math.min(rear, skin.radius(place, turn) * -HUMAN_TAPE_DIRECTIONS[-turn]!.sin);
    return origin[2] + (skin.middle(place)[1] + rear) * front[2];
  };
  const step = 1e-3;
  const slope = (support(step) - support(-step)) / (2 * step);
  const start = support(0);
  const depth = support(1) - start;
  // A waistward change of section can still move the maximum above
  // the seat. Bound the remaining sag by a parabola through the two
  // supports, using a quartic with zero value and slope at both ends.
  let lift = 0;
  if (depth > 0) for (const t of [0.125, 0.25, 0.5, 0.75]) {
    const target = start + t * t * depth;
    const rest = 1 - t;
    const weight = rest * rest;
    const current = support(t) - slope * t * weight;
    lift = Math.max(lift, (target - current) / (t * t * weight));
  }
  return (place) => {
    const t = (place - seat) / span;
    const u = t < 0 ? (seat - place) / (seat - crotch) : t;
    const rest = 1 - u;
    return (lift * Math.max(0, t) - slope) * t * (rest * rest);
  };
}

/**
 * Keep the parabola through the three measured depths while its
 * second derivative bounds the turn. Above that, solve z″ = k(1+a²z′²)
 * for a from zero (the parabola) to one (constant angular speed).
 * The angle then changes by at most |k| per mm. Where the chords
 * demand even more turn, distribute it uniformly over the whole span.
 * Both chords must yield the same tangent at the chest.
 */
function breastbone(points: readonly Point[]): (height: number) => number {
  const [, low, belly] = points[0]!;
  const [, middle, chest] = points[1]!;
  const [, high, notch] = points[2]!;
  const first = (chest - belly) / (middle - low);
  const next = (notch - chest) / (high - middle);
  const span = high - low;
  const bend = (next - first) / span;
  const flat = (y: number) => belly + (y - low) * (first + (y - middle) * bend);
  if (2 * Math.abs(bend) <= TURN) return flat;
  const scale = (turn: number): number => Math.min(1, Math.abs(turn) / (span * TURN));
  const tangent = (turn: number, dy: number, slope: number): number => {
    if (turn === 0) return slope - Math.sign(bend) * TURN * dy / 2;
    const a = scale(turn);
    const angle = turn * dy / span;
    const exponent = -a * slope * angle;
    // Both differences are quadratic in a at the parabolic limit.
    const change = Math.abs(exponent) < 1e-5
      ? exponent * (1 + exponent * (1 / 2 + exponent / 6))
      : AutoMovieGeometryMath.exp(exponent) - 1;
    const sine = AutoMovieGeometryMath.sin(angle / 2);
    return (-2 * (sine * sine) - change) / (a * AutoMovieGeometryMath.sin(angle));
  };
  const left = (turn: number): number => tangent(turn, low - middle, first);
  const right = (turn: number): number => tangent(turn, high - middle, next);
  const end = Math.sign(bend) * Math.PI;
  // A slope mismatch ds shifts depth over span by at most span * |ds| / 2, so BREASTBONE_MARGIN / span stays well inside 0.1 mm skin accuracy.
  const turn = AutoMovieGeometryIllinois.root(
    (value) => left(value) - right(value), Math.min(0, end), Math.max(0, end), BREASTBONE_MARGIN / span, 40,
  );
  if (!turn) return flat;
  const a = scale(turn);
  const slope = a * left(turn);
  const rate = turn / span;
  const change = (y: number): number => {
    const angle = (y - middle) * rate;
    const sine = AutoMovieGeometryMath.sin(angle / 2);
    return -2 * (sine * sine) - slope * AutoMovieGeometryMath.sin(angle);
  };
  if (change(low) <= -1 || change(high) <= -1) return flat;
  return (y) => {
    const delta = change(y);
    const logarithm = Math.abs(delta) < 1e-5
      ? delta * (1 + delta * (-1 / 2 + delta / 3))
      : AutoMovieGeometryMath.log(1 + delta);
    return chest - logarithm / (a * rate);
  };
}

/** As on the back, reserve one degree of the ten over 35 mm for the chords of the drawing. */
const TURN: number = (9 * Math.PI / 180) / 35;
/** Derived from 0.1 mm skin accuracy: a tenth of it bounds inclined section plane intersections. */
const SECTION_PLANE_MARGIN: number = 0.01;
/** Derived from 0.1 mm skin accuracy: a hundredth of it over the chest span bounds the breastbone tangent match and preserves smooth transition across the parabolic limit. */
const BREASTBONE_MARGIN: number = 1e-3;
