import type { IAutoMovieVector2, IAutoMovieVector3 } from "@automovie/interface";

import { measureChordMiss } from "../sweep-form/measureChordMiss";
import { subtract } from "../vectors/vector3";
import { angleBetween } from "../vectors/vector3/angleBetween";
import type { IDrawnLoop } from "./IDrawnLoop";

/** Halvings of the way between two knots. */
const HALVINGS: number = 6;

/** Halvings that a turn alone may ask for: 16 parts for a half circle. */
const SMOOTHING: number = 4;

/** Most radians between the two halves of an arc, so that its lines turn by 20 degrees at most. */
const BEND: number = Math.PI / 18;

const PROBES: readonly number[] = [0.25, 0.5, 0.75];

/**
 * Choose the phases round a loop at which its lines stand, the same at every station.
 *
 * Every knot of a section stands on a line. Between two of them the arc is halved until
 * its chords lie within the deviation at each of the stations and it looks smooth there.
 *
 * @param marks The marks of the loop at which it is an outline, by their order in it.
 * @param deviation Most distance of a chord from its arc, in metres.
 */
export function divideLoftColumns(
  loop: Pick<IDrawnLoop, "knots" | "passes">,
  marks: readonly number[],
  deviation: number,
): number[] {
  const read = (phase: number): IAutoMovieVector3[] => {
    const passes: readonly IAutoMovieVector2[] = loop.passes(phase >= 1 ? phase - 1 : phase);
    return marks.map((mark) => ({ ...passes[mark]!, z: 0 }));
  };
  const columns: number[] = [];
  const divide = (from: number, to: number, start: IAutoMovieVector3[], end: IAutoMovieVector3[], depth: number): void => {
    const probes: IAutoMovieVector3[][] = PROBES.map((share) => read(from + (to - from) * share));
    const middle: IAutoMovieVector3[] = probes[1]!;
    const coarse: boolean =
      probes.some((probe) => probe.some((point, s) => measureChordMiss(point, start[s]!, end[s]!) > deviation)) ||
      (depth > HALVINGS - SMOOTHING && middle.some((point, s) =>
        angleBetween(subtract(point, start[s]!), subtract(end[s]!, point)) > BEND));
    if (depth > 0 && coarse) {
      divide(from, (from + to) / 2, start, middle, depth - 1);
      divide((from + to) / 2, to, middle, end, depth - 1);
    } else columns.push(from >= 1 ? from - 1 : from);
  };
  const { knots } = loop;
  for (const [k, from] of knots.entries()) {
    const to: number = knots[k + 1] ?? knots[0]! + 1;
    divide(from, to, read(from), read(to), HALVINGS);
  }
  return columns;
}
