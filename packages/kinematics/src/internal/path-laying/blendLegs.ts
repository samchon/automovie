import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

import type { IWayPart } from "./IWayPart";
import { crossStates } from "./crossStates";

/** Change of a unit direction below which a line goes straight on. */
const STRAIGHT = 1e-12;

/** Change of a unit direction above which a line turns back. */
const BACK = 2 - 1e-9;

/**
 * Join straight lines between vertices with a direction and a bend that do not jump.
 *
 * Where the direction changes by `Δ`, the bend rises evenly from 0 over `a` metres before the
 * vertex and falls evenly behind it. That is two cubics, and they pass the vertex at a
 * distance of `a |Δ| / 6`. `a` is as long as the tolerance allows, and at most half of either
 * line. A line that turns back keeps its corner.
 *
 * @param vertices At least two, each apart from the one before it.
 * @param start The direction and the bend that are there at the begin, or `null` for those
 *   of the first line. Its excess fades out over a stretch that keeps the tolerance.
 * @param bends Shares at which the pieces of the eased step meet, for that stretch.
 */
export function blendLegs(
  vertices: readonly (readonly number[])[],
  start: { readonly direction: readonly number[]; readonly bend: readonly number[] } | null,
  bends: readonly [number, number],
  tolerance: number,
): IBlended {
  const size = (one: readonly number[]): number => Math.sqrt(
    one.reduce((sum, value) => sum + value * value, 0),
  );
  const minus = (
    one: readonly number[],
    other: readonly number[],
  ): readonly number[] => one.map((value, c) => value - other[c]!);
  const lengths: readonly number[] = vertices.slice(1).map((vertex, index) =>
    size(minus(vertex, vertices[index]!)),
  );
  const directions: readonly (readonly number[])[] = lengths.map(
    (length, index) =>
      minus(vertices[index + 1]!, vertices[index]!).map(
        (value) => value / length,
      ),
  );
  const passes: number[] = [0];
  for (const length of lengths) passes.push(passes.at(-1)! + length);

  const times: number[] = [0];
  const coefficients: number[] = [];
  const append = (
    to: number,
    cubic: (c: number) => readonly [number, number, number, number],
  ): void => {
    // Two joins that each take half of a line leave nothing between them but rounding.
    if (to - times.at(-1)! <= STRAIGHT * passes.at(-1)!) return;
    times.push(to);
    vertices[0]!.forEach((_, c) => coefficients.push(...cubic(c)));
  };
  const straight = (line: number, to: number): void => {
    const from: number = times.at(-1)! - passes[line]!;
    append(to, (c) => [
      vertices[line]![c]! + from * directions[line]![c]!,
      directions[line]![c]!,
      0,
      0,
    ]);
  };

  if (start) {
    const excess: readonly number[] = minus(start.direction, directions[0]!);
    const [turn, bend]: readonly [number, number] = [
      size(excess),
      size(start.bend),
    ];
    const [byTurn, byBend]: readonly [number, number] = [
      fade(1, 0),
      fade(0, 1),
    ];
    // The excess is at most byTurn · turn · a + byBend · bend · a².
    const [linear, square]: readonly [number, number] = [
      byTurn * turn,
      byBend * bend,
    ];
    const longest: number = linear + square === 0
      ? 0
      : (2 * tolerance) / (linear + Math.sqrt(linear * linear + 4 * square * tolerance));
    const reach: number = Math.min(longest, lengths[0]! / 2);
    if (reach > 0) {
      const eased: IWayPart = crossStates(bends)(
        0,
        reach,
        { value: vertices[0]!, slope: start.direction, bend: start.bend },
        {
          value: vertices[0]!.map(
            (value, c) => value + reach * directions[0]![c]!,
          ),
          slope: directions[0]!,
          bend: vertices[0]!.map(() => 0),
        },
      );
      times.push(...eased.times.slice(1));
      coefficients.push(...eased.coefficients);
    }
  }
  const corners: number[] = [];
  directions.forEach((goes, line) => {
    const came: readonly number[] | undefined = directions[line - 1];
    if (!came) return;
    const [vertex, change]: readonly [readonly number[], readonly number[]] = [
      vertices[line]!,
      minus(goes, came),
    ];
    const turn: number = size(change);
    if (turn >= BACK) corners.push(passes[line]!);
    const reach: number = turn <= STRAIGHT || turn >= BACK
      ? 0
      : Math.min(
          (6 * tolerance) / turn,
          lengths[line - 1]! / 2,
          lengths[line]! / 2,
        );
    straight(line - 1, passes[line]! - reach);
    if (reach === 0) return;
    append(passes[line]!, (c) => [
      vertex[c]! - reach * came[c]!,
      came[c]!,
      0,
      change[c]! / (6 * reach * reach),
    ]);
    append(passes[line]! + reach, (c) => [
      vertex[c]! + (change[c]! * reach) / 6,
      came[c]! + change[c]! / 2,
      change[c]! / (2 * reach),
      -change[c]! / (6 * reach * reach),
    ]);
  });
  straight(directions.length - 1, passes.at(-1)!);
  return { part: { times, coefficients }, passes, corners };

  /** Greatest value on the way from a slope and a bend to rest at 0, over a stretch of 1. */
  function fade(slope: number, bend: number): number {
    const rest = { value: [0], slope: [0], bend: [0] };
    const { times: knots, coefficients: cubics } = crossStates(bends)(
      0,
      1,
      { value: [0], slope: [slope], bend: [bend] },
      rest,
    );
    return knots.slice(1).reduce((most, knot, piece) => {
      const { least, greatest } = AutoMovieGeometryCubicPieceOperations.cubicRange(
        Float64Array.from(cubics),
        4 * piece,
        0,
        knot - knots[piece]!,
      );
      return Math.max(most, -least, greatest);
    }, 0);
  }
}

/** Straight lines one behind the other with their joins rounded, over their metres. */
interface IBlended {
  readonly part: IWayPart;

  /** Metres of each vertex. */
  readonly passes: readonly number[];

  /** Metres of each vertex at which the line turns back. */
  readonly corners: readonly number[];
}
