import type {
  AutoMovieVector2Tuple,
  IAutoMovieConstructionLoft,
  IAutoMovieNaturalCubicSpline,
} from "@automovie/interface";

import { createNaturalSpline } from "../curve-interpolation/createNaturalSpline";
import { deriveNaturalSpline } from "../curve-interpolation/deriveNaturalSpline";
import { evaluateNaturalSpline } from "../curve-interpolation/evaluateNaturalSpline";
import type { ILoftOutline } from "./ILoftOutline";

/**
 * Join one outline's knots by a cubic between every two of its corners, or by
 * one closed cubic when it has none.
 *
 * `phases` holds the knots' phases, increasing within one turn. An open arc is
 * the natural cubic through its knots. A closed outline repeats its knots
 * before and after the turn: a knot's influence falls below three tenths from
 * knot to knot, so thirty of them end below binary64 rounding.
 */
export function prepareLoftOutline(
  knots: readonly IAutoMovieConstructionLoft.IKnot[],
  phases: readonly number[],
): ILoftOutline {
  const count: number = knots.length;
  const corners: number[] = [];
  for (let i: number = 0; i < count; i++)
    if (knots[i]!.corner === true) corners.push(i);
  /** Spline over knots counted on without end round the outline. */
  function arc(first: number, last: number): IAutoMovieNaturalCubicSpline[] {
    const xs: number[] = [];
    const ys: number[][] = [[], []];
    for (let i: number = first; i <= last; i++) {
      const turn: number = Math.floor(i / count);
      const index: number = i - turn * count;
      xs.push(phases[index]! + turn);
      ys[0]!.push(1000 * knots[index]!.point[0]);
      ys[1]!.push(1000 * knots[index]!.point[1]);
    }
    return ys.map((values: number[]): IAutoMovieNaturalCubicSpline =>
      createNaturalSpline(xs, values),
    );
  }
  const arcs: IAutoMovieNaturalCubicSpline[][] =
    corners.length === 0
      ? [arc(-30, count + 30)]
      : corners.map((from: number, i: number): IAutoMovieNaturalCubicSpline[] =>
          arc(from, corners[i + 1] ?? corners[0]! + count),
        );
  return {
    phases,
    corners: corners.map((i: number): number => phases[i]!),
    at: (
      phase: number,
      within: number,
    ): [AutoMovieVector2Tuple, AutoMovieVector2Tuple, AutoMovieVector2Tuple] => {
      let chosen: IAutoMovieNaturalCubicSpline[] = arcs.at(-1)!;
      let turn: number = 0;
      if (corners.length > 0) {
        // The arc before the first corner is the last one, a turn earlier.
        if (within < phases[corners[0]!]!) turn = 1;
        else
          chosen =
            arcs
              .filter((spline): boolean => spline[0]!.xs[0]! <= within)
              .at(-1) ?? chosen;
      }
      const values: number[] = [];
      const first: number[] = [];
      const second: number[] = [];
      for (const spline of chosen) {
        values.push(evaluateNaturalSpline(spline, phase + turn));
        const [slope, bend]: [number, number] = deriveNaturalSpline(
          spline,
          phase + turn,
        );
        first.push(slope);
        second.push(bend);
      }
      return [
        [values[0]!, values[1]!],
        [first[0]!, first[1]!],
        [second[0]!, second[1]!],
      ];
    },
  };
}
