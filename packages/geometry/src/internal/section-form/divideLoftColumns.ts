import type {
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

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
  onColumn?: (phase: number, passes: readonly IAutoMovieVector2[]) => void,
): number[] {
  const read = (phase: number): IReadColumn => {
    const passes: readonly IAutoMovieVector2[] = loop.passes(
      phase >= 1 ? phase - 1 : phase,
    );
    return {
      raw: passes,
      points: marks.map((mark) => ({ ...passes[mark]!, z: 0 })),
    };
  };
  const columns: number[] = [];
  const divide = (
    from: number,
    to: number,
    start: IReadColumn,
    middle: IReadColumn,
    end: IReadColumn,
    depth: number,
  ): void => {
    if (depth > 0) {
      // The quarters of an arc are the middles of its halves, computed with the exact
      // midpoint expression used when recursing so `start.raw` matches `drawn.line(phase)` bit-for-bit.
      const mid: number = (from + to) / 2;
      const [before, after] = [
        read((from + mid) / 2),
        read((mid + to) / 2),
      ];
      const coarse: boolean =
        [before.points, middle.points, after.points].some((probe) =>
          probe.some(
            (point, s) =>
              measureChordMiss(point, start.points[s]!, end.points[s]!) >
              deviation,
          ),
        ) ||
        (depth > HALVINGS - SMOOTHING &&
          middle.points.some(
            (point, s) =>
              angleBetween(
                subtract(point, start.points[s]!),
                subtract(end.points[s]!, point),
              ) > BEND,
          ));
      if (coarse) {
        divide(from, mid, start, before, middle, depth - 1);
        divide(mid, to, middle, after, end, depth - 1);
        return;
      }
    }
    const phase: number = from >= 1 ? from - 1 : from;
    columns.push(phase);
    onColumn?.(phase, start.raw);
  };
  const { knots } = loop;
  const first: IReadColumn = read(knots[0]!);
  let start: IReadColumn = first;
  for (const [k, from] of knots.entries()) {
    const to: number = knots[k + 1] ?? knots[0]! + 1;
    const end: IReadColumn = k + 1 < knots.length ? read(to) : first;
    divide(from, to, start, read((from + to) / 2), end, HALVINGS);
    start = end;
  }
  return columns;
}

interface IReadColumn {
  readonly raw: readonly IAutoMovieVector2[];
  readonly points: IAutoMovieVector3[];
}
