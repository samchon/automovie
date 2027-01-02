import { AutoMovieGeometryMath, AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { cubicRest } from "../curve-writing/cubicRest";
import { boundFrames } from "../frame-moving/boundFrames";
import { directionsBetween } from "../frame-moving/directionsBetween";
import { BOUND_ROUNDING } from "../staged-motion/BOUND_ROUNDING";
import { hasCurve } from "../staging-opening/hasCurve";
import { pairSurfaces } from "../surface-touch/pairSurfaces";
import { pinSurface } from "../surface-touch/pinSurface";
import type { IPlaceState } from "./IPlaceState";
import type { ISampled } from "./ISampled";
import type { ISampledRow } from "./ISampledRow";
import { lengthOf } from "./lengthOf";
import { movementIndex } from "./movementIndex";
import { movingFrame } from "./movingFrame";
import { standingFrame } from "./standingFrame";

const { asin, cos, degrees, radians, sin } = AutoMovieGeometryMath;
const PLACE = ["x", "y", "z"] as const;
const TURN = ["turnX", "turnY", "turnZ"] as const;

/**
 * Prepare to prove that two frames of a relation stay within its tolerance between two readings that hold.
 *
 * What the second frame misses is a cubic of its values and rates at both readings, beside a rest that its fourth
 * rate bounds. The two ends of a cubic and its two controls enclose it, and the length of a miss is greatest at
 * one of them. The turn is compared by the unit numbers of its rotation, which `boundFrames` bounds.
 *
 * Between two balls, use the travel of their centres. A change of nearest features on other
 * curved surfaces still needs readings.
 *
 * @param frames The first two frames of the relation, and the moment at which it begins.
 * @param hold What the relation asks of its directions, and whether its surfaces meet.
 * @returns Answers for two readings of one part. `false` where a shorter time can still be proved, and `null` where
 *   nothing of the statement has a proof in this part.
 */
export function prepareHeldProof(
  props: Pick<AutoMovieKinematicsBaseChecking.IProps, "staging" | "schedule" | "pieces" | "tracks">,
  { frames, from: moment }: Pick<IAutoMovieResolvedStatement, "frames" | "from">,
  { meet, hold }: Pick<Extract<IAutoMovieResolvedStatement["statement"], { readonly type: "relation" }>, "meet" | "hold">,
): (from: ISampled, to: ISampled, part: IAutoMovieMotionInterval) => boolean | null {
  const { staging, schedule, pieces, tracks } = props;
  const axes: IAutoMovieResolvedFrame = frames[0]!;
  const target: IAutoMovieResolvedFrame = frames[1]!;
  const touches: boolean = meet === "surfaces";
  const axesHeld = [...PLACE, ...TURN];
  const ranged = axesHeld.filter((name) => hold?.[name]?.type === "bounded" && hasCurve(hold[name]));
  const kept = axesHeld.filter((name) => hold?.[name]?.type === "kept");
  // Over a plane, height is the height of the frame plus its lowest rotated
  // offset. A ball around that offset subtracts a constant from the height.
  const surfaces = touches && hold?.y?.type !== "open"
    ? pairSurfaces(staging, pinSurface(staging, axes), pinSurface(staging, target))
    : null;
  // Measure height in the bearing frame, even when it was named second.
  // Inverting the relative attitude preserves every quaternion derivative norm.
  const reverse = surfaces?.type === "round" && surfaces.first;
  const bearing = reverse ? target : axes;
  const above = reverse ? axes : target;
  const balls = surfaces?.type === "round" && surfaces.touch !== null &&
    surfaces.underRadius !== undefined && surfaces.over.points.length === 1 && !surfaces.over.disc;
  const arm = (): number | null => {
    if (!surfaces) return 0;
    if (surfaces.type !== "flat" && !(surfaces.type === "round" && (surfaces.touch === null || balls))) return null;
    const { points, disc } = surfaces.over;
    return points.reduce((length, point) => Math.max(length, AutoMovieGeometryVector3.length(point)), 0) +
      (disc?.radius ?? 0);
  };
  const radius = arm();
  const placed = PLACE.filter((name) => name !== "y" || radius !== null);
  const movingPlace = placed.some((name) => hasCurve(hold?.[name]));
  const begin: number = schedule.seconds[moment]!;

  let bounds: ReturnType<typeof boundFrames> | undefined;
  let knots: readonly number[] = [];
  let indexed: ReturnType<typeof movementIndex> | undefined;
  const indexMovement = () => {
    indexed ??= movementIndex(props);
    return indexed;
  };
  let stood: boolean | undefined;
  let ways: readonly ReturnType<typeof movingFrame>[] | undefined;
  const readPair = (second: number, side: "left" | "right" = "right") => {
    if (!ways) {
      const ground = { staging, schedule, pieces, tracks: tracks ?? [], indexMovement };
      ways = [axes, target].map((frame) => movingFrame(ground, frame));
    }
    const [one, other] = ways.map((way): IPlaceState | string => way.read(second, side));
    return typeof one === "string" || typeof other === "string"
      ? null
      : [one!.at, other!.at] as const;
  };
  // Both the distance and the short turn need the same right-hand frames.
  let last: { second: number; pair: ReturnType<typeof readPair> } | undefined;
  const pairAt = (second: number) => {
    if (!last || !Object.is(last.second, second)) last = { second, pair: readPair(second) };
    return last.pair;
  };
  /** The short rotation vector at the start, with the same facing as relateHold. */
  const turnAt = (second: number, side: "left" | "right" = "right"): Float64Array | null => {
    const pair = side === "right" ? pairAt(second) : readPair(second, side);
    if (!pair) return null;
    const [a, b] = pair;
    const facing = touches
      ? { ...b, rotation: AutoMovieGeometryQuaternion.multiply(b.rotation, { x: 1, y: 0, z: 0, w: 0 }) }
      : b;
    return directionsBetween(a, facing).subarray(3);
  };
  /** Bounds over a time. `null` where nothing bounds the frames there. */
  const boundOver = (kind: "place" | "attitude", { start, end }: IAutoMovieMotionInterval): Float64Array | null => {
    if (!bounds) {
      bounds = boundFrames({ staging, schedule, ...(tracks && { tracks }) }, pieces, [above], bearing);
      // Each derived frame contributes its own list of cuts.
      knots = [...bounds.knots].sort((a, b) => a - b);
    }
    let low = 0;
    let high = knots.length;
    while (low < high) {
      const mid = low + Math.floor((high - low) / 2);
      if (knots[mid]! <= start) low = mid + 1;
      else high = mid;
    }
    if (low < knots.length && knots[low]! < end) return OPEN;
    // Axes that stand turn nothing, so the distance to them changes no rate.
    stood ??= standingFrame(staging, bearing, (body) =>
      indexMovement().byBody.get(body)?.some(({ place, attitude }) => place !== null || attitude !== null) ?? false,
    ) !== null;
    const known: Float64Array | null = bounds.bound(0, kind, start, end, stood ? 0 : undefined);
    if (known !== null || stood || kind === "attitude") return known;
    // Only two frames that both move need their distance.
    const pair = pairAt(start);
    return pair === null ? null : bounds.bound(
      0, kind, start, end, AutoMovieGeometryVector3.distance(pair[0].position, pair[1].position),
    );
  };

  /** The bounds over the last part that was asked for, which serve every time in it. */
  let whole: { readonly part: IAutoMovieMotionInterval; readonly rates: Map<string, Float64Array | null> } | undefined;
  return (from, to, part) => {
    const span: number = to.second - from.second;
    const starts: boolean = touches && from.second === begin;
    // The last reading selects the rows to bound. A kept direction is
    // omitted at its own moment but still applies throughout the gap.
    for (const name of kept)
      if (!rowOf(to, name, name.startsWith("turn") ? "deg" : "m")) return false;
    // At a crossing, orderBounds can collapse both limits into one. Such
    // readings cannot recover the two cubics. Keep the original check.
    for (const name of ranged) {
      const unit = name.startsWith("turn") ? "deg" : "m";
      const a = rowOf(from, name, unit);
      const b = rowOf(to, name, unit);
      if (!a || !b || a.least >= a.most || b.least >= b.most) return false;
    }
    if (whole?.part !== part) whole = { part, rates: new Map() };
    const { rates } = whole;
    const overPart = (kind: "place" | "attitude"): Float64Array | null => {
      if (!rates.has(kind)) rates.set(kind, boundOver(kind, part));
      return rates.get(kind) ?? null;
    };
    const height = rowOf(to, "y", "m");
    if (radius === null && height) return false;
    const lever = radius && height ? radius : 0;
    const misses = [
      { kind: "place" as const, fits: fitPlace(placed, from, to, span, starts, lever, movingPlace, balls && height !== undefined) },
      { kind: "attitude" as const, fits: fitTurn(from, to, span, turnAt) },
    ].filter((one) => one.fits !== null);
    let proved: boolean | null = null;
    for (const { kind, fits } of misses) {
      const rotates = kind === "place" && lever > 0;
      const greatest = overPart(kind);
      if (greatest === null) return false;
      if (!fits!(greatest, rotates ? overPart("attitude") : null)) {
        if (from.second === part.start && to.second === part.end) return false;
        const gap = { start: from.second, end: to.second };
        const local = boundOver(kind, gap);
        if (local === null) return false;
        if (!fits!(local, rotates ? boundOver("attitude", gap) : null)) return false;
      }
      proved = true;
    }
    return proved;
  };
}

/** Whether bounds of the rates keep a miss within its tolerance. */
type Fits = (greatest: Float64Array, attitude: Float64Array | null) => boolean;

/** Bounds that no time satisfies. */
const OPEN: Float64Array = new Float64Array(5).fill(Infinity);

/** Greatest error of a parabola with both values and the rate at one end right, over the third rate and the cubed span. */
const PARABOLA: number = 2 / 81;

/**
 * Compare the place, or answer `null` where no direction of it has a proof.
 *
 * @param starts Whether two surfaces begin to meet at the first reading. A slip counts from there, so it is 0, and its
 *   rate can be missing.
 */
function fitPlace(
  names: readonly typeof PLACE[number][],
  from: ISampled,
  to: ISampled,
  span: number,
  starts: boolean,
  radius: number,
  moving: boolean,
  balls: boolean,
): Fits | null {
  const squares: Float64Array = new Float64Array(4);
  const lines = moving ? new Float64Array(4) : null;
  let tolerance: number = Infinity;
  let bends: boolean = false;
  let chord: boolean = false;
  for (const name of names) {
    const last: ISampledRow | undefined = rowOf(to, name, "m");
    if (last === undefined) continue;
    const first: ISampledRow | undefined = rowOf(from, name, "m");
    const slip = starts && name !== "y";
    if (first === undefined && !slip) return () => false;
    // A slip can omit its first row. With a keyed target its initial rate
    // matters. Subdivide this gap and bound the later ones normally.
    if (first === undefined && moving) return () => false;
    const requested = heldControls(first, last, span);
    if (requested === null) return () => false;
    const value: number = slip ? 0 : first!.value;
    const after: number = last.change === null ? last.value : last.value - (span * last.change) / 3;
    let before: number;
    if (last.change === null) {
      chord = true;
      before = value;
    } else if (first !== undefined && first.change !== null) before = value + (span * first.change) / 3;
    else {
      // The control of the parabola, raised to those of a cubic.
      before = (value + 2 * (last.value - (span * last.change) / 2)) / 3;
      bends = true;
    }
    [value, before, after, last.value].forEach((one, index) => {
      const target = requested?.[index] ?? last;
      const miss = missOf(target, one, one) / last.tolerance;
      squares[index]! += miss * miss;
      if (!lines) return;
      const linear = index === 3 ? last.value : value + index * (last.value - value) / 3;
      const straight = missOf(target, linear, linear);
      lines[index]! += (straight * straight) / (last.tolerance * last.tolerance);
    });
    tolerance = Math.min(tolerance, last.tolerance);
  }
  if (tolerance === Infinity) return null;
  const along = Math.sqrt(lines ? Math.max(...lines) : Math.max(squares[0]!, squares[3]!));
  const worst: number = Math.sqrt(Math.max(...squares));
  return (greatest, attitude) => {
    if (balls) {
      // Subtracting two fixed radii does not change the rate of the centre distance.
      // A Lipschitz function departs from its chord by at most half its rate times the span.
      if (radius > 0 && !attitude) return false;
      const travel = greatest[1]! * span / 2 + radius * (attitude?.[1] ?? 0) * span;
      return along + (travel + BOUND_ROUNDING * (greatest[0]! + radius + travel)) / tolerance <= 1;
    }
    if (radius > 0 && attitude?.[1] !== 0) {
      // A change of the lowest corner can break the tangent. Each candidate
      // height changes by at most 2 R |q'| per second, and so does the minimum.
      // Its departure from the chord is at most half that rate times the span.
      if (!attitude) return false;
      const turn = radius * (attitude[1]! * span + BOUND_ROUNDING);
      const rest = chordRest(greatest, span) + BOUND_ROUNDING * greatest[0]! + (1 + BOUND_ROUNDING) * turn;
      return along + rest / tolerance <= 1;
    }
    // With zero acceleration the chord is exact. Fixed ranges need just
    // its endpoints, keyed places need all four difference controls.
    if (greatest[2] === 0) return along <= 1;
    const line = chordRest(greatest, span) + BOUND_ROUNDING * greatest[0]!;
    if (along + line / tolerance <= 1) return true;
    if (chord) return false;
    const rest: number = cubicRest(greatest[4]!, span) + BOUND_ROUNDING * greatest[0]! +
      (bends ? (1 + BOUND_ROUNDING) * PARABOLA * greatest[3]! * span * span * span : 0);
    return worst + rest / tolerance <= 1;
  };
}

/**
 * Subtract the two cubic limits separately between key cuts. Their four
 * controls must stay ordered or the original comparison needs a closer look.
 */
function heldControls(
  first: ISampledRow | undefined,
  last: ISampledRow,
  span: number,
): readonly Pick<ISampledRow, "least" | "most">[] | null | undefined {
  if (stands(last) && (!first || (stands(first) && first.least === last.least && first.most === last.most)))
    return undefined;
  if (!first) return null;
  const controls = [
    first,
    { least: first.least + first.leastRate * span / 3, most: first.most + first.mostRate * span / 3 },
    { least: last.least - last.leastRate * span / 3, most: last.most - last.mostRate * span / 3 },
    last,
  ];
  return controls.every(({ least, most }) => least <= most) ? controls : null;
}

/** A vector leaves its chord by at most the second rate times the squared span over eight. */
function chordRest(greatest: Float64Array, span: number): number {
  return (1 + BOUND_ROUNDING) * greatest[2]! * span * span / 8;
}

/** Compare all three turns by their rates, or just the held components by the chord. */
function fitTurn(
  from: ISampled,
  to: ISampled,
  span: number,
  turnAt: (second: number, side?: "left" | "right") => Float64Array | null,
): Fits | null {
  const first: readonly (ISampledRow | undefined)[] = TURN.map((name) => rowOf(from, name, "deg"));
  const last: readonly (ISampledRow | undefined)[] = TURN.map((name) => rowOf(to, name, "deg"));
  const isTold = (row: ISampledRow | undefined): row is ISampledRow =>
    row !== undefined && row.change !== null && stands(row);
  const moving = last.some((row, i) => {
    const begin = first[i];
    return row && (!stands(row) || (begin && (
      !stands(begin) || row.least !== begin.least || row.most !== begin.most)));
  });
  if (moving || !first.every(isTold) || !last.every(isTold)) {
    if (moving || last.some((row) => row && (row.least > 0 || row.most < 0))) {
      // chooseTurn takes the smaller Euclidean miss of the two ways around.
      // The short one alone therefore suffices if it stays short. At half
      // angle a, the rotation vector stretches unit quaternion motion by
      // at most 2a/sin(a), at most pi up to a half turn, or 180 in degrees.
      const short = turnAt(from.second);
      if (!short) return () => false;
      let squared = 0;
      let tolerance = Infinity;
      for (const [axis, end] of last.entries()) {
        if (!end) continue;
        const begin = first[axis];
        if (!begin) return () => false;
        const requested = heldControls(begin, end, span);
        if (requested === null) return () => false;
        const gap = requested
          ? Math.max(...requested.map((range) => missOf(range, short[axis]!, short[axis]!)))
          : missOf(end, short[axis]!, short[axis]!);
        squared += gap * gap;
        tolerance = Math.min(tolerance, end.tolerance);
      }
      const angle = Math.hypot(short[0]!, short[1]!, short[2]!);
      const miss = Math.sqrt(squared);
      return (greatest) => {
        const change = 180 * ((1 + BOUND_ROUNDING) * span * greatest[1]! + BOUND_ROUNDING);
        return angle + change < 180 && miss + change <= tolerance;
      };
    }
    // For any rotation vector v, |q_i| <= |v_i| / 2. In the other direction the short vector
    // has |v_i| <= pi |q_i|. This also bounds a zero yaw while pitch or roll is free.
    let squared = 0;
    let tolerance = Infinity;
    for (const [axis, end] of last.entries()) {
      const begin = first[axis];
      if (!end) continue;
      if (!begin || !stands(end) || !stands(begin)) return () => false;
      const bound = Math.PI * Math.max(Math.abs(begin.value), Math.abs(end.value)) / 2;
      const miss = missOf(end, -bound, bound) / end.tolerance;
      squared += miss * miss;
      tolerance = Math.min(tolerance, end.tolerance);
    }
    if (tolerance === Infinity) return null;
    const worst = Math.sqrt(squared);
    let finish: Float64Array | null | undefined;
    return (greatest) => {
      if (worst + 180 * (chordRest(greatest, span) + BOUND_ROUNDING) / tolerance <= 1) return true;
      // The chord estimate can overstate even a constant component by pi/2.
      // Bound the short vector from the first frame instead. Its length
      // includes the free axes, so a turn through 180 cannot change branch.
      const change = 180 * ((1 + BOUND_ROUNDING) * span * greatest[1]! + BOUND_ROUNDING);
      const short = turnAt(from.second);
      if (!short || !(Math.hypot(short[0]!, short[1]!, short[2]!) + change < 180)) return false;
      let excess = 0;
      for (const [axis, row] of last.entries()) {
        if (!row) continue;
        const value = short[axis]!;
        const miss = missOf(row, value - change, value + change);
        excess += miss * miss;
      }
      if (Math.sqrt(excess) <= tolerance) return true;
      // On this short branch the rotation vector is f(w) times the vector
      // part of q. For w >= 0, f(w) = 2 integral from 0 to infinity of
      // 1/(cosh(t)+w) dt. Bounding its first two derivatives at w=0 gives
      // |f| <= pi, |f'| <= 2, |f''| <= pi. Apply the product rule twice.
      const angular = greatest[2]!;
      const speed = greatest[1]!;
      const acceleration = (Math.PI + 2) * angular + (Math.PI + 4) * (speed * speed);
      const rest = degrees((1 + BOUND_ROUNDING) * acceleration * span * span / 8 + BOUND_ROUNDING);
      if (rest <= tolerance) {
        if (finish === undefined) finish = turnAt(to.second, "left");
        if (!finish) return false;
        // Distance to the fixed box is convex along the endpoint chord.
        let startMiss = 0;
        let endMiss = 0;
        for (const [axis, row] of last.entries()) {
          if (!row) continue;
          const startError = missOf(row, short[axis]!, short[axis]!);
          startMiss += startError * startError;
          const endError = missOf(row, finish[axis]!, finish[axis]!);
          endMiss += endError * endError;
        }
        return Math.sqrt(Math.max(startMiss, endMiss)) + rest <= tolerance;
      }
      return false;
    };
  }
  const one: ITurn | null = halfTurn(first);
  const other: ITurn | null = halfTurn(last);
  // Beyond half a turn the other way about counts too.
  if (one === null || other === null) return () => false;
  const controls: readonly (readonly number[])[] = [
    one.values,
    one.values.map((value, axis) => value + (span * one.rates[axis]!) / 3),
    other.values.map((value, axis) => value - (span * other.rates[axis]!) / 3),
    other.values,
  ];
  const farthest: number = Math.max(...controls.map(lengthOf));
  const across: number = lengthOf([...one.values.map((value, axis) => value + other.values[axis]!), one.cosine + other.cosine]);
  const tolerance: number = Math.min(...last.map((row) => row.tolerance));
  return (greatest) => {
    const rest: number = cubicRest(greatest[4]!, span) + BOUND_ROUNDING;
    const sine: number = farthest + rest;
    // Both signs of the four numbers are one turn. The way to the other sign would be longer than they can go.
    if (sine >= 1 || span * greatest[1]! >= across) return false;
    // The rotation vector is the vector part times twice the half angle over its sine.
    const most: number = degrees(2 * (sine > 0.001 ? asin(sine) / sine : 1 + sine * sine));
    const least: number = degrees(2);
    let worst: number = 0;
    for (const control of controls) {
      let squared: number = 0;
      for (const [axis, value] of control.entries()) {
        const row: ISampledRow = last[axis]!;
        const miss: number = missOf(row, Math.min(least * value, most * value), Math.max(least * value, most * value)) / row.tolerance;
        squared += miss * miss;
      }
      worst = Math.max(worst, squared);
    }
    return Math.sqrt(worst) + (most * rest) / tolerance <= 1;
  };
}

/** The vector part of a unit rotation with its rate, and the fourth number. */
interface ITurn {
  readonly values: readonly number[];
  readonly rates: readonly number[];
  readonly cosine: number;
}

/** Read the rotation of three turns in degrees, or answer `null` at half a turn or more. */
function halfTurn(rows: readonly ISampledRow[]): ITurn | null {
  const vector: readonly number[] = rows.map((row) => radians(row.value));
  const changes: readonly number[] = rows.map((row) => radians(row.change!));
  const angle: number = lengthOf(vector);
  if (angle >= Math.PI) return null;
  const small: boolean = angle < 0.001;
  const squared: number = angle * angle;
  const share: number = small ? 1 / 2 - squared / 48 : sin(angle / 2) / angle;
  const cosine: number = cos(angle / 2);
  // The change of that share is this number times the angle and its rate.
  const bend: number = small ? squared / 960 - 1 / 24 : (cosine / 2 - share) / squared;
  const along: number = vector.reduce((sum, value, axis) => sum + value * changes[axis]!, 0);
  return {
    values: vector.map((value) => share * value),
    rates: vector.map((value, axis) => share * changes[axis]! + bend * along * value),
    cosine,
  };
}

function rowOf({ rows }: ISampled, name: string, unit: string): ISampledRow | undefined {
  return rows.find((row) => row.part === name && row.unit === unit);
}

/** Whether the bounds of a row stay as they are. */
function stands(row: ISampledRow): boolean {
  return row.leastRate === 0 && row.mostRate === 0;
}

/** How far a range of values reaches out of what is asked. */
function missOf({ least, most }: Pick<ISampledRow, "least" | "most">, low: number, high: number): number {
  return Math.max(least - low, high - most, 0);
}
