import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
  IAutoMovieStagedEvent,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSampleBody,
} from "@automovie/interface";

import type { ISeam } from "./ISeam";
import type { ReadMotion } from "./ReadMotion";
import type { ReportFinding } from "./ReportFinding";
import { isStill } from "./isStill";

/**
 * Part of a value by which its left and right side may differ where nothing changes.
 *
 * Sixty links in a row that each round by four units in the last place differ by 5e-14 of
 * the greatest length. This leaves a factor of 10^4. It is no tolerance of a motion: it
 * holds for places up to 10^5 m and counts for lengths below 1 m as for 1 m.
 */
const ROUNDING: number = 1 / 1073741824;

/**
 * Part of a value, for each second of the shorter piece, by which the rates at a knot may
 * differ. The coefficients of a cubic divide a difference of two values by its length, so
 * they carry the rounding of the values as an error of the rate.
 */
const DIVIDED: number = 64 * Number.EPSILON;

/**
 * Test that nothing jumps where no event of the same second says so.
 *
 * A value may jump at a change of its body alone, and a rate at each event that names
 * the body. A body that passes from one holder to another is compared in the world, so
 * its new holder may change its rate and never its place. An impact is a knot of
 * everything that moves in its bodies, because a contact in the middle of a smooth piece
 * would have no effect.
 */
export function checkSeams(
  motion: IAutoMovieStagedMotion,
  events: readonly IAutoMovieStagedEvent[],
  read: ReadMotion,
  report: ReportFinding,
): void {
  for (const [number, { id, rig, exists, coordinates, placements }] of motion.bodies.entries()) {
    const own: readonly IAutoMovieStagedEvent[] = events.filter((event) => event.bodies.includes(number));
    const judge = ({ second, what, value, rate, valueSpan, rateSpan, sides }: ISeam): void => {
      const here: readonly IAutoMovieStagedEvent[] = own.filter((event) => event.second === second);
      const stays: boolean = value <= valueSpan || here.some((event) => event.kind === "change");
      const flows: boolean = rate <= rateSpan || here.some((event) => event.kind !== "instant");
      if (stays && flows) return;
      report({
        kind: "conflict", segments: ["bodies", number], value: [second, ...sides],
        expected: `An event of ${id} at ${second} s that explains the jump, or none`,
        reason: `${stays ? "The rate" : "The value"} of ${what} of ${id} jumps by ${stays ? rate : value} at ${second} s, where ${
          here.length ? `only ${here.map((event) => `${event.kind} of ${event.statement.path.join("/")}`).join(", ")} is` : "nothing is"} stated.`,
        fix: stays ? "State what stops, strikes or lets go of the body there, or join both movements smoothly." : "Begin the later movement where the earlier one ends.",
      });
    };
    const impacts: readonly number[] = own.flatMap((event) => (event.kind === "impact" ? [event.second] : []));
    const walk = (curve: IAutoMovieStagedCurve, what: string, span: IAutoMovieMotionInterval): void => {
      for (const seam of listSeams(curve, what, span)) judge(seam);
      const { times, coefficients, width } = curve;
      if (isStill(coefficients, width)) return;
      for (const second of impacts)
        if (second > Math.max(times[0]!, span.start) && second < Math.min(times[times.length - 1]!, span.end) && !times.includes(second))
          report({
            kind: "conflict", segments: ["bodies", number], value: second, expected: `A knot of ${what} of ${id} at ${second} s`,
            reason: `An impact of ${id} at ${second} s lies inside a piece of ${what}, so it changes nothing there.`,
            fix: "Cut the movement at the second of the impact.",
          });
    };
    coordinates.forEach((curve, index) => {
      const { of, axis } = rig.coordinates[index]!;
      if (curve >= 0) for (const span of exists) walk(motion.curves[curve]!, `the coordinate ${axis === null ? of : `${of}.${axis}`}`, span);
    });
    placements.forEach(({ interval, place, attitude }, index) => {
      walk(motion.curves[place]!, "the place of the root", interval);
      walk(motion.curves[attitude]!, "the attitude of the root", interval);
      if (index === 0) return;
      const [left, right] = (["left", "right"] as const).map((side) => read({ second: interval.start, side, rates: true }).bodies[number]!);
      for (const seam of compareRoots(interval.start, left!, right!)) judge(seam);
    });
  }
}

/** List the knots of a curve inside a span of time at which its sides differ by more than rounding. */
function listSeams({ kind, width, times, coefficients }: IAutoMovieStagedCurve, what: string, { start, end }: IAutoMovieMotionInterval): readonly ISeam[] {
  const seams: ISeam[] = [];
  // Two unit quaternions lie half as far apart as their attitudes, in radians.
  const turn: number = kind === "attitude" ? 2 : 1;
  for (let piece: number = 1; piece < times.length - 1; ++piece) {
    const second: number = times[piece]!;
    if (second <= start || second >= end) continue;
    const before: number = second - times[piece - 1]!;
    const begin: number = 4 * width * piece;
    let [size, speed, apart, bent]: [number, number, number, number] = [0, 0, 0, 0];
    for (let next: number = begin; next < begin + 4 * width; next += 4) {
      const last: number = next - 4 * width;
      const right: number = coefficients[next]!;
      const rightRate: number = coefficients[next + 1]!;
      const jump: number = right - AutoMovieGeometryCubicPieceOperations.cubicValue(coefficients, last, before);
      const bend: number = rightRate - AutoMovieGeometryCubicPieceOperations.cubicRate(coefficients, last, before);
      size += right * right;
      speed += rightRate * rightRate;
      apart += jump * jump;
      bent += bend * bend;
    }
    const value: number = turn * Math.sqrt(apart);
    const rate: number = turn * Math.sqrt(bent);
    const valueSpan: number = ROUNDING * Math.max(1, Math.sqrt(size));
    const rateSpan: number = ROUNDING * Math.max(1, turn * Math.sqrt(speed)) + (DIVIDED * turn * Math.sqrt(size)) / Math.min(before, times[piece + 1]! - second);
    if (value <= valueSpan && rate <= rateSpan) continue;
    const sides: readonly number[] = Array.from({ length: width }, (_, component) => begin + 4 * component).flatMap((next) =>
      [AutoMovieGeometryCubicPieceOperations.cubicValue(coefficients, next - 4 * width, before), coefficients[next]!]);
    seams.push({ second, what, sides, value, valueSpan, rate, rateSpan });
  }
  return seams;
}

/** Compare where a body stands and how it moves on both sides of a change of its holder. */
function compareRoots(second: number, left: IAutoMovieStagedSampleBody, right: IAutoMovieStagedSampleBody): readonly ISeam[] {
  if (left.type === "absent" || right.type === "absent") return [];
  const compare = (what: string, a: Float64Array, b: Float64Array, first: number, value: boolean): ISeam => {
    const [one, other] = [a.subarray(first, first + 3), b.subarray(first, first + 3)];
    const apart: number = lengthOf(Array.from(one, (number, index) => other[index]! - number));
    const span: number = ROUNDING * Math.max(1, lengthOf(other));
    return value
      ? { second, what, sides: [...one, ...other], value: apart, valueSpan: span, rate: 0, rateSpan: 0 }
      : { second, what, sides: [...one, ...other], value: 0, valueSpan: 0, rate: apart, rateSpan: span };
  };
  const [one, other] = [left.frames.subarray(3, 7), right.frames.subarray(3, 7)];
  const along: number = one.reduce((sum, number, index) => sum + number * other[index]!, 0) < 0 ? -1 : 1;
  const turned: number = 2 * lengthOf(Array.from(one, (number, index) => along * other[index]! - number));
  return [
    compare("the place of the root", left.frames, right.frames, 0, true),
    { second, what: "the attitude of the root", sides: [...one, ...other], value: turned, valueSpan: ROUNDING, rate: 0, rateSpan: 0 },
    compare("the place of the root", left.velocities!, right.velocities!, 0, false),
    compare("the attitude of the root", left.velocities!, right.velocities!, 3, false),
  ];
}

function lengthOf(numbers: readonly number[] | Float64Array): number {
  let sum: number = 0;
  for (const one of numbers) sum += one * one;
  return Math.sqrt(sum);
}
