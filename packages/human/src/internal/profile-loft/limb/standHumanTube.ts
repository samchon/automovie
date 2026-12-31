import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanRigFrame } from "../IHumanRigFrame";
import { HUMAN_DIGIT_TURNS } from "./HUMAN_DIGIT_TURNS";
import type { IHumanLimbTube } from "./IHumanLimbTube";

/** Intervals along the foot, including both ends. */
const PLACES: number = 96;
/** Coarse stride on the `PLACES` grid (16 coarse intervals = 17 rows, refined around contact stations). */
const COARSE_STRIDE: number = 6;
/** The sole uses a five-degree grid. Also visit each drawn toe direction between its samples. */
const SOLE: readonly number[] = Array.from(
  { length: 36 },
  (_, i) => 180 + 5 * i,
);
const TOE: readonly number[] = [
  ...SOLE,
  ...HUMAN_DIGIT_TURNS.filter((angle) => angle >= 180 && !SOLE.includes(angle)),
];
const COARSE_SOLE: readonly number[] = Array.from(
  { length: 12 },
  (_, i) => 180 + 15 * i,
);
const COARSE_TOE: readonly number[] = [
  ...COARSE_SOLE,
  ...HUMAN_DIGIT_TURNS.filter((angle) => angle >= 180 && !COARSE_SOLE.includes(angle)),
];
/**
 * Stand a skin on the ground, the level of zero.
 *
 * The ground touches a skin from below on a line. The skin is moved straight up or down by the height of that line,
 * so what touched it stands on the ground and nothing lies under it. All points of an upright line move alike. The
 * breadths and lengths seen from above therefore stay, and a section across the way keeps its girth. The front of
 * the tube faces up.
 *
 * - `both`: the ground touches the skin on either side of the middle of the way, as it does a heel and a ball.
 * - `end`: the start of the way stays and the skin turns about it until the ground touches it before the end, as a toe
 *   turns about the head of its metatarsal. The start only rises where the skin would lie under the ground there.
 *
 * @param way Start and end of the way on which the skin rests, in millimetres: left, up and forward.
 */
export function standHumanTube(
  tube: IHumanLimbTube, [start, end]: readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple], rest: "both" | "end",
): IHumanLimbTube {
  const ahead: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.unit([
    end[0] - start[0],
    0,
    end[2] - start[2],
  ])!;
  const ax: number = ahead[0];
  const az: number = ahead[2];
  const fx: number = rest === "both" ? (start[0] + end[0]) * 0.5 : start[0];
  const fz: number = rest === "both" ? (start[2] + end[2]) * 0.5 : start[2];
  const along = (point: AutoMovieVector3Tuple): number =>
    (point[0] - fx) * ax + (point[2] - fz) * az;
  const { from: first, to: last } = tube.reach;
  const span: number = last - first;
  const invPlaces: number = 1 / PLACES;
  const coarseTurns: readonly number[] = rest === "both" ? COARSE_SOLE : COARSE_TOE;
  const fineTurns: readonly number[] = rest === "both" ? SOLE : TOE;

  // Coarse pass on `0, 6, 12, ..., 96` x 15-deg bottom bearings (~12x fewer tube.at calls),
  // then refine at full `PLACES = 96` x 5-deg resolution strictly around supporting contact rows.
  const skin: IPoint[] = [];
  const rowBest: { readonly k: number; readonly way: number; readonly height: number; readonly turn: number }[] = [];
  for (let k: number = 0; k <= PLACES; k += COARSE_STRIDE) {
    const place: number = first + span * (k * invPlaces);
    let minH: number = Infinity;
    let minW: number = 0;
    let minTurn: number = 270;
    for (let j: number = 0; j < coarseTurns.length; ++j) {
      const turn: number = coarseTurns[j]!;
      const point: AutoMovieVector3Tuple = tube.at(place, turn);
      const w: number = (point[0] - fx) * ax + (point[2] - fz) * az;
      const h: number = point[1];
      skin.push([w, h, place]);
      if (h < minH) {
        minH = h;
        minW = w;
        minTurn = turn;
      }
    }
    rowBest.push({ k, way: minW, height: minH, turn: minTurn });
  }
  const coarseTouch: ILine = touchFromBelow(skin);
  let cLevel: number = coarseTouch.level;
  let cBehind: number = coarseTouch.slope;
  let cBefore: number = coarseTouch.slope;
  if (rest === "end") {
    cLevel = Math.min(0, coarseTouch.level);
    cBehind = 0;
    cBefore = Infinity;
    for (let i: number = 0; i < skin.length; ++i) {
      const [w, h] = skin[i]!;
      if (w < -ON) {
        const s: number = (h - cLevel) / w;
        if (s > cBehind) cBehind = s;
      } else if (w > ON) {
        const s: number = (h - cLevel) / w;
        if (s < cBefore) cBefore = s;
      }
    }
  }
  // Refine fine stations within +-COARSE_STRIDE of any coarse row near the supporting line.
  const refineMask: Uint8Array = new Uint8Array(PLACES + 1);
  const rowCenterTurn: Float64Array = new Float64Array(PLACES + 1);
  for (let r: number = 0; r < rowBest.length; ++r) {
    const { k, way: w, height: h, turn } = rowBest[r]!;
    const lineH: number = cLevel + (w < 0 ? cBehind : cBefore) * w;
    if (h - lineH <= REFINE_BAND) {
      const lo: number = Math.max(0, k - COARSE_STRIDE);
      const hi: number = Math.min(PLACES, k + COARSE_STRIDE);
      for (let m: number = lo; m <= hi; ++m) {
        refineMask[m] = 1;
        rowCenterTurn[m] = turn;
      }
    }
  }
  const coarseTurnSet: Set<number> = new Set(coarseTurns);
  for (let k: number = 0; k <= PLACES; ++k) {
    if (!refineMask[k]) continue;
    const isCoarseRow: boolean = k % COARSE_STRIDE === 0;
    const place: number = first + span * (k * invPlaces);
    const center: number = rowCenterTurn[k]!;
    const loTurn: number = center - 20;
    const hiTurn: number = center + 20;
    for (let j: number = 0; j < fineTurns.length; ++j) {
      const turn: number = fineTurns[j]!;
      if (turn < loTurn || turn > hiTurn) continue;
      if (isCoarseRow && coarseTurnSet.has(turn)) continue;
      const point: AutoMovieVector3Tuple = tube.at(place, turn);
      skin.push([(point[0] - fx) * ax + (point[2] - fz) * az, point[1], place]);
    }
  }
  const touching: ILine = touchFromBelow(skin);
  const supports: number[] = [...(tube.supports ?? [])];
  let line: { readonly level: number; readonly behind: number; readonly before: number } =
    { level: touching.level, behind: touching.slope, before: touching.slope };
  if (rest === "end") {
    const level: number = Math.min(0, touching.level);
    let behindSlope: number = 0;
    let beforeSlope: number = Infinity;
    let heel: number | undefined;
    let tip: number | undefined;
    for (let i: number = 0; i < skin.length; ++i) {
      const [w, h, place] = skin[i]!;
      if (w < -ON) {
        const s: number = (h - level) / w;
        if (s > behindSlope) {
          behindSlope = s;
          heel = place;
        }
      } else if (w > ON) {
        const s: number = (h - level) / w;
        if (s < beforeSlope) {
          beforeSlope = s;
          tip = place;
        }
      }
    }
    if (heel !== undefined) supports.push(heel);
    if (tip !== undefined) supports.push(tip);
    line = { level, behind: behindSlope, before: beforeSlope };
  } else supports.push(...touching.contacts);
  const { level, behind, before } = line;
  /** Way up at a point. It is the same before and after the move, which leaves the way along the foot. */
  const rise = (point: AutoMovieVector3Tuple): number => {
    const way: number = along(point);
    return -(level + (way < 0 ? behind : before) * way);
  };
  const move = (point: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [
    point[0],
    point[1] + rise(point),
    point[2],
  ];
  const back = (point: AutoMovieVector3Tuple, out: AutoMovieVector3Tuple = [0, 0, 0]): AutoMovieVector3Tuple => {
    out[0] = point[0];
    out[1] = point[1] - rise(point);
    out[2] = point[2];
    return out;
  };
  // Only these exact readers consume a point synchronously. A retained
  // inverse, a nested query or a callback gets its own coordinates.
  const source = tube.over.borrow;
  const native = source !== undefined && source.frame === tube.frame && source.placeOf === tube.placeOf;
  let inverse: AutoMovieVector3Tuple | undefined = native ? [0, 0, 0] : undefined;
  const placeOf = (point: AutoMovieVector3Tuple): number | null => {
    const out = inverse;
    if (!out) return tube.placeOf(back(point));
    inverse = undefined;
    try {
      return tube.placeOf(back(point, out));
    } finally {
      inverse = out;
    }
  };
  const over: IHumanLimbTube["over"] = (point, place, contact) => {
    const out = inverse;
    if (!out || contact)
      return tube.over(back(point), place, contact && ((skin, middle) => contact(move(skin), middle && move(middle))));
    inverse = undefined;
    try {
      return tube.over(back(point, out), place);
    } finally {
      inverse = out;
    }
  };
  over.from = (point) => {
    // A neighbouring toe holds its bone fixed across all bearings of
    // a row. Grounding is a shear in world space, independent of place.
    const original = back(point);
    return (place) => tube.over(original, place);
  };
  const frame = (place: number): IHumanRigFrame => {
    const section = tube.frame(place);
    return { origin: move(section.origin), along: section.along, front: section.front, side: section.side };
  };
  if (native) over.borrow = {
    frame,
    placeOf,
    origin(place, out) {
      source.origin(place, out);
      out[1] += rise(out);
    },
  };
  return {
    ...tube,
    // The loft must include the material sections that set the
    // ground line, even after the webs and nail bed are fitted.
    supports,
    frame,
    at: (place, direction) => move(tube.at(place, direction)),
    offset: (point, delta) => {
      // The sole and toe may turn about different ground contacts.
      // Carry both ends of a depth ordinate through the same shear.
      const start = back(point);
      return move(tube.offset ? tube.offset(start, delta) : AutoMovieGeometrySolidVector.add(start, delta));
    },
    placeOf,
    bearing: (point, place) => tube.bearing(back(point), place),
    over,
  };
}

/** A point this far under a line lies on it, in millimetres. */
const ON: number = 1e-9;
/** Vertical margin above the coarse supporting line within which stations are refined at full resolution, in millimetres. */
const REFINE_BAND: number = 3;

/** A sample and its material station before the foot is grounded. */
type IPoint = readonly [way: number, height: number, place: number];

interface ILine {
  /** Height at the way of zero. */
  readonly level: number;
  readonly slope: number;
  readonly contacts: readonly [heel: number, ball: number];
}

/** The line that touches points on both sides of the way of zero and has none under it. */
function touchFromBelow(skin: readonly IPoint[]): ILine {
  const lowest = (side: 1 | -1): IPoint =>
    skin.filter(([way]) => side * way > 0).reduce(
      (least, one) => (one[1] < least[1] ? one : least),
    );
  let [behind, before]: [IPoint, IPoint] = [lowest(-1), lowest(1)];
  // Each round takes the point farthest under the line, so the level falls until none is left.
  for (;;) {
    const slope: number = (before[1] - behind[1]) / (before[0] - behind[0]);
    const level: number = before[1] - slope * before[0];
    const under = ([way, height]: IPoint): number => height -
      level -
      slope * way;
    const next: IPoint = skin.reduce((least, one) => (under(one) < under(least)
      ? one
      : least));
    if (under(next) > -ON) return { level, slope, contacts: [behind[2], before[2]] };
    if (next[0] < 0) behind = next;
    else before = next;
  }
}
