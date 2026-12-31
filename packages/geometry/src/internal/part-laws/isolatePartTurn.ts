import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelEquation,
  IAutoMovieModelUnknown,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { atan2Binary64, cosBinary64 } from "../binary64/binary64Operations";
import {
  type IMotionKeyFraction,
  MOTION_KEY_ONE,
  MOTION_KEY_ZERO,
  addMotionKeyFractions,
  divideMotionKeyFractions,
  multiplyMotionKeyFractions,
  roundMotionKeyFraction,
  subtractMotionKeyFractions,
  toMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import { encloseUnitPolynomialRoots } from "../exact-polynomials/solveUnitPolynomialRoots";
import { axis } from "../rigid-transforms/transform/axis";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { length } from "../vectors/vector3/length";
import { normalize } from "../vectors/vector3/normalize";
import { type Polynomial, add, multiply, projectQuadratics, scale, subtract } from "./partPolynomial";

type Vector = readonly [Polynomial, Polynomial, Polynomial];
type ChartBounds = readonly [Polynomial, Polynomial];
type SlideBounds = readonly [number, number];

interface IFrame {
  readonly point: Vector;
  readonly normal?: Vector;
  readonly denominator: Polynomial;
}

/**
 * Eliminate the coordinates in a turn pair or a turn and a slide. An arm stays on a
 * sphere about its pivot, so meeting arms can use two scalar projections.
 * Other pairs use the resultant of their half-angle quadratics. At a meeting
 * with a slide and two turns, eliminate the slide in its own frame first.
 */
export function isolatePartTurn(
  members: readonly Required<IAutoMovieModelUnknown>[],
  equations: readonly IAutoMovieModelEquation[],
  base: (anchor: IAutoMovieModelAnchor) => IAutoMovieTransform,
  slide?: string,
): readonly (readonly number[])[] | undefined {
  if (members.length === 1) return scalarTurn(members[0]!, equations, base);
  if (members.length > 3) return undefined;
  if (members.length === 3) {
    const shift = members.find(({ id }) => id === slide);
    if (!shift) return undefined;
    const [u, v] = members.filter((member) => member !== shift);
    for (const eq of equations) {
      if (eq.type !== "meet") continue;
      const [moving, target] = eq.of.moves?.some((m) => m.by === slide)
        ? [eq.of, eq.with] : [eq.with, eq.of];
      const moves = moving.moves ?? [];
      const index = moves.findIndex((m) => m.by === slide);
      const step = moves[index];
      if (!step || !("slide" in step)) continue;
      const all = [...moves, ...target.moves ?? []];
      if (all.length !== 3 ||
          ![u!, v!].every(({ id }) => all.some((m) => m.by === id && "turn" in m))) continue;
      const { offset, ...anchor } = moving;
      const frame = turnFrame(u!, base, v, false);
      const tail = frame({ ...anchor, moves: moves.slice(index + 1) });
      const oppositeFrame = frame(target);
      if (!tail || !oppositeFrame) continue;
      const origin = vector({ x: 0, y: 0, z: 0, ...offset });
      const center = difference(oppositeFrame.point, times(origin, oppositeFrame.denominator));
      let point = center;
      let denominator = oppositeFrame.denominator;
      // Undo the prefix in authored order. Each variable occurs once across
      // the two endpoints, so the full row has degree at most (2, 2).
      for (const move of moves.slice(0, index)) {
        if (!("turn" in move)) return undefined;
        const chart = move.by === u!.id ? FIRST_CHART : SECOND_CHART;
        const inverse = times(vector(normalize(move.turn)), [toMotionKeyFraction(-1)]);
        point = rotate(inverse, point, chart);
        denominator = multiply(denominator, chart.circle);
      }
      const gap = difference(times(point, tail.denominator), times(tail.point, denominator));
      const { x, y, z } = step.slide;
      const d = [x, y, z];
      const pivot = d.indexOf(d.reduce((a, b) => Math.abs(a) >= Math.abs(b) ? a : b));
      if (!d[pivot]) continue;
      // The two transverse equations contain every solution, even at a
      // tangent. The remaining component determines the signed slide.
      const eliminateV = projection(false);
      const eliminateU = projection(true);
      const transverse: Polynomial[] = [];
      let left: Polynomial | undefined;
      let right: Polynomial | undefined;
      for (const [i, p] of gap.entries()) {
        if (i === pivot) continue;
        const row = subtract(scale(p, d[pivot]!), scale(gap[pivot]!, d[i]!));
        if (!row.some((entry) => entry.numerator)) break;
        transverse.push(row);
        left = eliminateV(row);
        right = eliminateU(row);
      }
      if (!left || !right) continue;
      const firstRoots = new Map<number, ChartBounds>();
      const secondRoots = new Map<number, ChartBounds>();
      if (!collectAngles(u!, left, firstRoots) || !collectAngles(v!, right, secondRoots)) return undefined;
      const axisRow = gap[pivot]!;
      const divisor = scale(multiply(denominator, tail.denominator), d[pivot]!);
      const at = (position: number): Polynomial => subtract(axisRow, scale(divisor, position));
      let positions: readonly SlideBounds[] | undefined;
      if (!target.moves?.length && (index === 0 || index === moves.length - 1)) {
        const arm: Vector = [[tail.point[0][0]!], [tail.point[1][0]!], [tail.point[2][0]!]];
        positions = reachPositions(shift, center, arm, vector(step.slide), index === 0);
        if (!positions) return undefined;
      }
      const intervals = positions?.map(([lo, hi]) => {
        const lower = at(lo);
        return { lower, upper: lo === hi ? lower : at(hi), value: lo + (hi - lo) / 2 };
      });
      const roots: number[][] = [];
      for (const [a, first] of firstRoots) for (const [b, second] of secondRoots) {
        if (transverse.some((row) => chartSign(row, first, second))) continue;
        let position: number;
        if (intervals) {
          const matches = intervals.filter(({ lower, upper }) => {
            const sign = chartSign(lower, first, second);
            return !sign || (lower !== upper && sign * chartSign(upper, first, second) <= 0);
          });
          if (matches.length > 1) return undefined;
          if (!matches.length) continue;
          position = matches[0]!.value;
        } else {
          position = slideAt(axisRow, d[pivot]!, first[0], second[0]);
          if (position < shift.min && !chartSign(at(shift.min), first, second)) return undefined;
          if (position > shift.max && !chartSign(at(shift.max), first, second)) return undefined;
        }
        if (position >= shift.min && position <= shift.max)
          roots.push(members.map((member) => member === shift ? position : member === u ? a : b));
      }
      return roots;
    }
    return undefined;
  }
  for (const equation of equations) {
    if (equation.type !== "meet") continue;
    const { of, with: other } = equation;
    if (!arm(of) || !arm(other) || of.moves![0]!.by === other.moves![0]!.by) continue;
    const first = members[0]!;
    const second = members[1]!;
    const [a, b] = of.moves![0]!.by === first.id ? [of, other] : [other, of];
    const x = project(first, a, b);
    const y = project(second, b, a);
    if (!x || !y) continue;
    return x.flatMap(([u]) => y.map(([v]) => [u!, v!]));
  }
  const swapped = members[0]!.id === slide;
  const first = members[swapped ? 1 : 0]!;
  const second = members[swapped ? 0 : 1]!;
  const eliminateSecond = projection(false);
  const eliminateFirst = projection(true);
  let a: Polynomial | undefined;
  let b: Polynomial | undefined;
  for (const eq of equations) {
    const other = opposite(eq);
    if (eq.type === "distance" || (eq.type === "on" && other.moves?.length)) continue;
    const variables = [...eq.of.moves ?? [], ...other.moves ?? []].map((move) => move.by);
    if (new Set(variables).size !== variables.length) continue;
    for (const p of turnRows(first, eq, base, second)) {
      if (!p.some((value) => value.numerator)) continue;
      // Each variable occurs once. Exponents i + 3j put the coefficients
      // of x^i y^j at distinct slots in one nine-entry array.
      a ??= eliminateSecond(p);
      b ??= eliminateFirst(p);
      if (!a || !b) continue;
      const x = anglesOf(first, a);
      const y = slide === undefined ? anglesOf(second, b) : positionsOf(second, b);
      if (!x || !y) return undefined;
      return x.flatMap(([u]) => y.map(([v]) => swapped ? [v!, u!] : [u!, v!]));
    }
  }
  return undefined;

  function projection(transpose: boolean): (row: Polynomial) => Polynomial | undefined {
    let previous: readonly [Polynomial, Polynomial, Polynomial] | undefined;
    return (row) => {
      const degree = (k: number): Polynomial =>
        [0, 1, 2].map((i) => row[transpose ? k + 3 * i : i + 3 * k] ?? MOTION_KEY_ZERO);
      const quadratic = degree(2);
      const middle = degree(1);
      const constant = degree(0);
      const linear = members.length === 2 && slide !== undefined && !transpose;
      if (!quadratic.some((x) => x.numerator) && !middle.some((x) => x.numerator)) {
        // A sole constant in the eliminated variable may also vanish at
        // its half-angle pole. A second equation must decide that axis.
        if (linear || (row.length <= 3 && !transpose)) return constant;
      }
      if (!previous) previous = [quadratic, middle, constant];
      else {
        const resultant = linear
          ? subtract(multiply(previous[1], constant), multiply(middle, previous[2]))
          : projectQuadratics(previous, [quadratic, middle, constant]);
        if (resultant.some((x) => x.numerator)) return resultant;
      }
      return undefined;
    };
  }

  function arm(anchor: IAutoMovieModelAnchor): boolean {
    const moves = anchor.moves;
    return !!moves?.length && anchor.part === null && !!anchor.reach &&
      !anchor.until && !anchor.facing && !anchor.spread && !anchor.align &&
      moves.every((move) => "turn" in move && move.by === moves[0]!.by);
  }

  function project(
    member: Required<IAutoMovieModelUnknown>, point: IAutoMovieModelAnchor, pivot: IAutoMovieModelAnchor,
  ): readonly (readonly number[])[] | undefined {
    const distance = length({ x: 0, y: 0, z: 0, ...pivot.reach });
    if (!distance || distance === Infinity) return undefined;
    return scalarTurn(member, [{
      type: "distance", distance, of: point,
      from: { part: null, ...(pivot.offset && { offset: pivot.offset }) },
    }], base);
  }

}

/**
 * Outside both turns the moving radius has fixed length. Isolate the slide
 * directly so rounding a half angle cannot discard a closed endpoint.
 */
function reachPositions(
  { min, max }: IAutoMovieModelUnknown,
  center: Vector,
  arm: Vector,
  direction: Vector,
  before: boolean,
): readonly SlideBounds[] | undefined {
  if (min === max) return [[min, min]];
  const low = toMotionKeyFraction(min);
  const width = subtractMotionKeyFractions(toMotionKeyFraction(max), low);
  const shift = times(direction, [low, width]);
  const radius = before ? arm : center;
  const delta = before ? difference(center, shift) : sum(arm, shift);
  const row = subtract(dot(delta, delta), dot(radius, radius));
  const roots = encloseUnitPolynomialRoots(row, min, max, low, width);
  const positions: SlideBounds[] = [];
  if (roots.atStart === 0) positions.push([min, min]);
  for (const { start, end, count } of roots.interior) {
    if (count !== 1) return undefined;
    positions.push([start, end]);
  }
  if (roots.atEnd === 0) positions.push([max, max]);
  return positions;
}

/**
 * Reject mismatched projected roots before the placement tolerance can hide
 * a wrong branch. In one signed chart every monomial has constant sign and
 * monotone magnitude in both absolute parameters, including at the pole.
 */
function chartSign(row: Polynomial, a: ChartBounds, b: ChartBounds): number {
  let low = MOTION_KEY_ZERO;
  let high = MOTION_KEY_ZERO;
  for (const [i, coefficient] of row.entries()) {
    if (!coefficient.numerator) continue;
    const u = i % 3;
    const v = Math.floor(i / 3);
    const lo = multiplyMotionKeyFractions(coefficient, multiplyMotionKeyFractions(a[0][u]!, b[0][v]!));
    const hi = multiplyMotionKeyFractions(coefficient, multiplyMotionKeyFractions(a[1][u]!, b[1][v]!));
    low = addMotionKeyFractions(low, hi.numerator < 0n ? hi : lo);
    high = addMotionKeyFractions(high, hi.numerator < 0n ? lo : hi);
  }
  return low.numerator > 0n ? 1 : high.numerator < 0n ? -1 : 0;
}

/** Evaluate a biquadratic in the two homogeneous charts, including their poles. */
function slideAt(row: Polynomial, step: number, a: Polynomial, b: Polynomial): number {
  let value: IMotionKeyFraction = MOTION_KEY_ZERO;
  for (const [i, coefficient] of row.entries()) {
    if (!coefficient.numerator) continue;
    const term = multiplyMotionKeyFractions(a[i % 3]!, b[Math.floor(i / 3)]!);
    value = addMotionKeyFractions(value, multiplyMotionKeyFractions(coefficient, term));
  }
  const circle = (p: Polynomial): IMotionKeyFraction => addMotionKeyFractions(p[0]!, p[2]!);
  const divisor = multiplyMotionKeyFractions(toMotionKeyFraction(step),
    multiplyMotionKeyFractions(circle(a), circle(b)));
  return roundMotionKeyFraction(divideMotionKeyFractions(value, divisor));
}

function positionsOf(member: IAutoMovieModelUnknown, row: Polynomial): readonly (readonly number[])[] {
  const { min, max } = member;
  if (min === max) return [[min]];
  const low = toMotionKeyFraction(min);
  const width = subtractMotionKeyFractions(toMotionKeyFraction(max), low);
  const roots = encloseUnitPolynomialRoots(row, min, max, low, width);
  const values = roots.atStart === 0 ? [[min]] : [];
  for (const { start, end } of roots.interior) values.push([start + (end - start) / 2]);
  if (roots.atEnd === 0) values.push([max]);
  return values;
}

/**
 * Isolate a turn shared by one or more moves. For t = tan(angle / 2), each
 * rotation has denominator 1 + t². Retain the full degree so that reversing
 * coefficients also tests the pole at 180 degrees.
 */
function scalarTurn(
  member: Required<IAutoMovieModelUnknown>,
  equations: readonly IAutoMovieModelEquation[],
  base: (anchor: IAutoMovieModelAnchor) => IAutoMovieTransform,
): readonly (readonly number[])[] | undefined {
  for (const equation of equations) {
    const row = turnRows(member, equation, base).find((p) => p.some((v) => v.numerator));
    if (row) return anglesOf(member, row);
  }
  return undefined;
}

function anglesOf(
  member: Required<IAutoMovieModelUnknown>,
  row: Polynomial,
): readonly (readonly number[])[] | undefined {
  if (member.min === member.max) return [[member.min]];
  const angles: Set<number> = new Set();
  if (!collectAngles(member, row, angles)) return undefined;
  return [...angles].sort((x, y) => Math.abs(x - member.start) - Math.abs(y - member.start) || x - y)
    .map((angle) => [angle]);
}

function collectAngles(
  { min, max, start }: Required<IAutoMovieModelUnknown>,
  row: Polynomial,
  out: Set<number> | Map<number, ChartBounds>,
): boolean {
  if (!Number.isSafeInteger(Math.trunc(start / 360))) return false;
  let separated = true;
  for (const sign of [1, -1]) {
    const direct = sign === 1 ? row : row.map((value, i) =>
      i % 2 ? subtractMotionKeyFractions(MOTION_KEY_ZERO, value) : value);
    for (const reciprocal of [false, true]) {
      const coefficients = reciprocal ? [...direct].reverse() : direct;
      const roots = encloseUnitPolynomialRoots(coefficients, 0, 1, MOTION_KEY_ZERO, MOTION_KEY_ONE);
      if (sign === 1 && roots.atStart === 0) include(reciprocal ? 180 : 0, 0, reciprocal);
      if (!reciprocal && roots.atEnd === 0) include(sign * 90, sign, false);
      for (const { start: lo, end: hi, count } of roots.interior) {
        if (count !== 1) return false;
        const t = lo + (hi - lo) / 2;
        const radians = reciprocal ? atan2Binary64(1, t) : atan2Binary64(t, 1);
        include(sign * radians * (360 / Math.PI), sign * lo, reciprocal, sign * hi);
      }
    }
  }
  return separated;

  function include(angle: number, lo: number, reciprocal: boolean, hi: number = lo): void {
    // For a periodic root only the neighbours of the start can win.
    const cycle = Math.round((start - angle) / 360);
    const basis = (t: number): Polynomial => {
      const f = toMotionKeyFraction(t);
      const square = multiplyMotionKeyFractions(f, f);
      return reciprocal ? [square, f, MOTION_KEY_ONE] : [MOTION_KEY_ONE, f, square];
    };
    let bounds: ChartBounds | undefined;
    for (const k of [cycle, cycle - 1, cycle + 1]) {
      const value = angle + 360 * k;
      if (value < min || value > max) continue;
      if (out instanceof Set) out.add(value);
      else {
        if (out.has(value)) separated = false;
        if (!bounds) {
          const near = basis(lo);
          bounds = [near, lo === hi ? near : basis(hi)];
        }
        out.set(value, bounds);
      }
    }
  }
}

function opposite(eq: IAutoMovieModelEquation): IAutoMovieModelAnchor {
  return eq.type === "meet" ? eq.with : eq.type === "on" ? eq.plane :
    eq.type === "distance" ? eq.from : eq.to;
}

function turnRows(
  member: Required<IAutoMovieModelUnknown>,
  eq: IAutoMovieModelEquation,
  base: (anchor: IAutoMovieModelAnchor) => IAutoMovieTransform,
  second?: Required<IAutoMovieModelUnknown>,
): readonly Polynomial[] {
  const frame = turnFrame(member, base, second, eq.type !== "meet" && eq.type !== "distance");
  const a = frame(eq.of);
  const b = frame(opposite(eq));
  if (!a || !b) return [];
  const denominator = multiply(a.denominator, b.denominator);
  let rows: readonly Polynomial[];
  if (eq.type === "angle")
    rows = [subtract(dot(a.normal!, b.normal!), scale(denominator, cosBinary64(eq.angle * (Math.PI / 180))))];
  else if (eq.type === "parallel") rows = cross(a.normal!, b.normal!);
  else {
    const delta = difference(times(a.point, b.denominator), times(b.point, a.denominator));
    if (eq.type === "meet") rows = delta;
    else if (eq.type === "on")
      rows = [subtract(dot(delta, b.normal!), scale(multiply(denominator, b.denominator), eq.height ?? 0))];
    else {
      const radius = scale(denominator, eq.distance);
      rows = [subtract(dot(delta, delta), multiply(radius, radius))];
    }
  }
  return rows;
}

function turnFrame(
  member: Required<IAutoMovieModelUnknown>,
  base: (anchor: IAutoMovieModelAnchor) => IAutoMovieTransform,
  second: Required<IAutoMovieModelUnknown> | undefined,
  normals: boolean,
): (anchor: IAutoMovieModelAnchor) => IFrame | undefined {
  return (anchor) => {
    if (anchor.part !== null || anchor.contact || anchor.align || anchor.spread ||
        anchor.until || anchor.facing || anchor.cast || anchor.nearest || anchor.touch ||
        anchor.station || anchor.limb || anchor.farthest) return undefined;
    const local = base({ part: null, ...(anchor.turn && { turn: anchor.turn }) });
    let point = vector(rotateVector(local.rotation, { x: 0, y: 0, z: 0, ...anchor.reach }));
    let normal = normals ? vector(axis(local, "y")) : undefined;
    let denominator: Polynomial = [MOTION_KEY_ONE];
    const moves = anchor.moves ?? [];
    for (let i = moves.length - 1; i >= 0; i--) {
      const move = moves[i]!;
      if ("slide" in move) {
        if (!second || move.by !== second.id) return undefined;
        const low = toMotionKeyFraction(second.min);
        const width = subtractMotionKeyFractions(toMotionKeyFraction(second.max), low);
        const slide = multiply(denominator, [low, MOTION_KEY_ZERO, MOTION_KEY_ZERO, width]);
        point = sum(point, times(vector(move.slide), slide));
        continue;
      }
      const chart = move.by === member.id ? FIRST_CHART : move.by === second?.id ? SECOND_CHART : undefined;
      if (!chart) return undefined;
      const direction = vector(normalize(move.turn));
      point = rotate(direction, point, chart);
      if (normal) normal = rotate(direction, normal, chart);
      denominator = multiply(denominator, chart.circle);
    }
    const offset = vector({ x: 0, y: 0, z: 0, ...anchor.offset });
    return { point: sum(point, times(offset, denominator)), ...(normal && { normal }), denominator };
  };
}

const FIRST_CHART = chart(1);
const SECOND_CHART = chart(3);

function chart(power: number) {
  const zero = MOTION_KEY_ZERO;
  const gap = new Array<typeof zero>(power - 1).fill(zero);
  const twice = toMotionKeyFraction(2);
  return {
    circle: [MOTION_KEY_ONE, ...gap, zero, ...gap, MOTION_KEY_ONE],
    sine: [zero, ...gap, twice],
    versine: [zero, ...gap, zero, ...gap, twice],
  };
}

function rotate(direction: Vector, v: Vector, { circle, sine, versine }: ReturnType<typeof chart>): Vector {
  const first = cross(direction, v);
  const second = cross(direction, first);
  // Rodrigues in half-angle coordinates, with a common positive denominator.
  return sum(times(v, circle), sum(
    times(first, sine),
    times(second, versine),
  ));
}

function vector({ x, y, z }: IAutoMovieVector3): Vector {
  return [[toMotionKeyFraction(x)], [toMotionKeyFraction(y)], [toMotionKeyFraction(z)]];
}

function sum(a: Vector, b: Vector): Vector {
  return [add(a[0], b[0]), add(a[1], b[1]), add(a[2], b[2])];
}

function difference(a: Vector, b: Vector): Vector {
  return [subtract(a[0], b[0]), subtract(a[1], b[1]), subtract(a[2], b[2])];
}

function times(a: Vector, b: Polynomial): Vector {
  return [multiply(a[0], b), multiply(a[1], b), multiply(a[2], b)];
}

function cross(a: Vector, b: Vector): Vector {
  return [
    subtract(multiply(a[1], b[2]), multiply(a[2], b[1])),
    subtract(multiply(a[2], b[0]), multiply(a[0], b[2])),
    subtract(multiply(a[0], b[1]), multiply(a[1], b[0])),
  ];
}

function dot(a: Vector, b: Vector): Polynomial {
  return add(add(multiply(a[0], b[0]), multiply(a[1], b[1])), multiply(a[2], b[2]));
}
