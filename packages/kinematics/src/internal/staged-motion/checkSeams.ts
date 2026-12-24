import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
  IAutoMovieStagedEvent,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSampleBody,
} from "@automovie/interface";

import { coordinateTolerance } from "../least-work/coordinateTolerance";
import type { ISeam } from "./ISeam";
import type { ReadMotion } from "./ReadMotion";
import type { ReportFinding } from "./ReportFinding";
import { compareSides } from "./compareSides";
import { isStill } from "./isStill";
import { unrollCurve } from "./unrollCurve";

/** Part by which rounding may part two places of a root, as {@link compareSides} has it for two pieces. */
const ROUNDING: number = 1 / 1073741824;

/**
 * Test that nothing jumps where no event of the same second says so.
 *
 * A value may jump at a change of its body alone, and a rate at each event that names
 * the body. A body that passes from one holder to another is compared in the world, so
 * its new holder may change its rate and never its place. A rate that differs by less than
 * the tolerance of its value for each second does not jump, as in the check of a movement.
 * An impact is a knot of everything that moves in its bodies, because a contact in the
 * middle of a smooth piece would have no effect.
 */
export function checkSeams(
  { bodies, staging: { tolerance } }: Pick<IAutoMovieResolvedStaging, "bodies" | "staging">,
  motion: IAutoMovieStagedMotion,
  events: readonly IAutoMovieStagedEvent[],
  read: ReadMotion,
  report: ReportFinding,
): void {
  for (
    const [number, { id, rig, exists, coordinates, placements }] of
    motion.bodies.entries()
  ) {
    const own: readonly IAutoMovieStagedEvent[] = events.filter((event) =>
      event.bodies.includes(number),
    );
    /** @param near Greatest difference of two rates that are one, in their unit. */
    const judge = (
      { second, what, value, rate, valueSpan, rateSpan, sides }: ISeam,
      near: number,
    ): void => {
      const here: readonly IAutoMovieStagedEvent[] = own.filter(
        (event) => event.second === second,
      );
      const stays: boolean = value <= valueSpan ||
        here.some((event) => event.kind === "change");
      const flows: boolean = rate <= Math.max(rateSpan, near) ||
        here.some((
        event,
      ) => event.kind !== "instant");
      if (stays && flows) return;
      report({
        kind: "conflict", segments: ["bodies", number], value: [second, ...sides],
        expected: `An event of ${id} at ${second} s that explains the jump, or none`,
        reason: `${stays ? "The rate" : "The value"} of ${what} of ${id} jumps by ${stays ? rate : value} at ${second} s, where ${
          here.length ? `only ${here.map((event) => `${event.kind} of ${event.statement.path.join("/")}`).join(", ")} is` : "nothing is"} stated.`,
        fix: stays ? "State what stops, strikes or lets go of the body there, or join both movements smoothly." : "Begin the later movement where the earlier one ends.",
      });
    };
    const impacts: readonly number[] = own.flatMap(
      (event) => (event.kind === "impact" ? [event.second] : []),
    );
    // In a curve that comes again each pass has knots of its own, where a player changes the piece.
    const walk = (
      written: IAutoMovieStagedCurve,
      what: string,
      span: IAutoMovieMotionInterval,
      near: number,
    ): void => {
      const curve: IAutoMovieStagedCurve = unrollCurve(written);
      for (const seam of listSeams(curve, what, span)) judge(seam, near);
      const { times, coefficients, width } = curve;
      if (isStill(coefficients, width)) return;
      for (const second of impacts)
        if (
          second > Math.max(times[0]!, span.start) &&
          second < Math.min(times[times.length - 1]!, span.end) &&
          !times.includes(second)
        )
          report({
            kind: "conflict", segments: ["bodies", number], value: second, expected: `A knot of ${what} of ${id} at ${second} s`,
            reason: `An impact of ${id} at ${second} s lies inside a piece of ${what}, so it changes nothing there.`,
            fix: "Cut the movement at the second of the impact.",
          });
    };
    coordinates.forEach((curve, index) => {
      const { of, axis } = rig.coordinates[index]!;
      const near: number = coordinateTolerance(
        bodies[number]!.rig,
        index,
        tolerance,
      );
      if (curve >= 0)
        for (const span of exists)
        walk(motion.curves[curve]!, `the coordinate ${axis === null ? of : `${of}.${axis}`}`, span, near);
    });
    placements.forEach(({ interval, place, attitude }, index) => {
      walk(motion.curves[place]!, "the place of the root", interval, tolerance.distance);
      walk(motion.curves[attitude]!, "the attitude of the root", interval, AutoMovieGeometryMath.radians(tolerance.angle));
      if (index === 0) return;
      const [left, right] = (["left", "right"] as const).map((side) => read({ second: interval.start, side, rates: true }).bodies[number]!);
      // The player tells turning speeds in degrees.
      for (const seam of compareRoots(interval.start, left!, right!))
        judge(seam, seam.what === "the place of the root" ? tolerance.distance : tolerance.angle);
    });
  }
}

/**
 * List the knots of a curve inside a span of time at which its sides differ by more than
 * rounding.
 *
 * Before its first and behind its last knot a curve keeps its value, so a rate there is a
 * jump like any other.
 */
function listSeams(
  { width, times, coefficients }: IAutoMovieStagedCurve,
  what: string,
  { start, end }: IAutoMovieMotionInterval,
): readonly ISeam[] {
  const seams: ISeam[] = [];
  const pieceAt = (piece: number): compareSides.IPiece | null =>
    piece < 0 || piece > times.length - 2
      ? null
      : {
          coefficients,
          first: 4 * width * piece,
          seconds: times[piece + 1]! - times[piece]!,
        };
  const rest = (
    piece: compareSides.IPiece,
    second: number,
  ): compareSides.IPiece => ({
    coefficients: Float64Array.from({ length: 4 * width }, (_, index) =>
      (index % 4 ? 0 : AutoMovieGeometryCubicPieceOperations.cubicValue(coefficients, piece.first + index, second))),
    first: 0, seconds: piece.seconds,
  });
  for (const [knot, second] of times.entries()) {
    if (second <= start || second >= end) continue;
    const [before, behind] = [pieceAt(knot - 1), pieceAt(knot)];
    const left: compareSides.IPiece = before ?? rest(behind!, 0);
    const right: compareSides.IPiece = behind ?? rest(before!, before!.seconds);
    const apart = compareSides(width, left, right);
    if (apart.value <= apart.valueSpan && apart.rate <= apart.rateSpan)
      continue;
    const sides: readonly number[] = Array.from({ length: width }, (
      _,
      component,
    ) => 4 * component).flatMap((
      at,
    ) =>
      [AutoMovieGeometryCubicPieceOperations.cubicValue(left.coefficients, left.first + at, left.seconds), right.coefficients[right.first + at]!]);
    seams.push({ second, what, sides, ...apart });
  }
  return seams;
}

/** Compare where a body stands and how it moves on both sides of a change of its holder. */
function compareRoots(
  second: number,
  left: IAutoMovieStagedSampleBody,
  right: IAutoMovieStagedSampleBody,
): readonly ISeam[] {
  if (left.type === "absent" || right.type === "absent") return [];
  const compare = (
    what: string,
    a: Float64Array,
    b: Float64Array,
    first: number,
    value: boolean,
  ): ISeam => {
    const [one, other] = [
      a.subarray(first, first + 3),
      b.subarray(first, first + 3),
    ];
    const apart: number = lengthOf(
      Array.from(one, (number, index) => other[index]! - number),
    );
    const span: number = ROUNDING * Math.max(1, lengthOf(other));
    return value
      ? {
          second,
          what,
          sides: [...one, ...other],
          value: apart,
          valueSpan: span,
          rate: 0,
          rateSpan: 0,
        }
      : {
          second,
          what,
          sides: [...one, ...other],
          value: 0,
          valueSpan: 0,
          rate: apart,
          rateSpan: span,
        };
  };
  const [one, other] = [
    left.frames.subarray(3, 7),
    right.frames.subarray(3, 7),
  ];
  const along: number = one.reduce((sum, number, index) => sum + number * other[index]!, 0) < 0
    ? -1
    : 1;
  const turned: number = 2 *
    lengthOf(Array.from(one, (number, index) => along * other[index]! - number));
  return [
    compare("the place of the root", left.frames, right.frames, 0, true),
    {
      second,
      what: "the attitude of the root",
      sides: [...one, ...other],
      value: turned,
      valueSpan: ROUNDING,
      rate: 0,
      rateSpan: 0,
    },
    compare(
      "the place of the root",
      left.velocities!,
      right.velocities!,
      0,
      false,
    ),
    compare(
      "the attitude of the root",
      left.velocities!,
      right.velocities!,
      3,
      false,
    ),
  ];
}

function lengthOf(numbers: readonly number[] | Float64Array): number {
  let sum: number = 0;
  for (const one of numbers) sum += one * one;
  return Math.sqrt(sum);
}
