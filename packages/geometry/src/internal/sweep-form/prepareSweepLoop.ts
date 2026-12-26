import type {
  IAutoMovieParameterizeSweepSection,
  IAutoMovieSweepSection,
  IAutoMovieVector2,
} from "@automovie/interface";

import { countSweepColumns } from "./countSweepColumns";
import { parameterizeSweepSection } from "./parameterizeSweepSection";
import { prepareKnotValues } from "./prepareKnotValues";

/**
 * Carry one loop from station to station, each point to the same point of the next.
 *
 * @param sections The loop at each station: polygons of equally many corners, or curves.
 * @param columns Points of a curved loop. Omit for the fewest that keep the deviation.
 */
export function prepareSweepLoop({ sections, knots, smooth, columns, deviation }: {
  readonly sections: readonly IAutoMovieSweepSection[];
  readonly knots: readonly number[];
  readonly smooth: boolean;
  readonly columns: number | undefined;
  readonly deviation: number;
}): (at: number) => IAutoMovieVector2[] {
  const corners: (number | null)[] = sections.map((section) => section.type === "polygon" ? section.points.length : null);
  const uneven: number = corners.findIndex((count) => count !== corners[0]);
  if (uneven >= 0)
    throw new Error(corners[0] === null
      ? `sweep station ${uneven} must be a curve like station 0`
      : `sweep station ${uneven} must be a polygon of ${corners[0]} corners like station 0`);
  const curves: IAutoMovieParameterizeSweepSection.IResult[] = sections.map(parameterizeSweepSection);
  const count: number = corners[0] ?? columns ?? countSweepColumns(curves, deviation);
  const samples: IAutoMovieVector2[][] = sections.map((section, k) =>
    section.type === "polygon" ? section.points
      : Array.from({ length: count }, (_, j) => curves[k]!.point(j / count)));
  const readers = Array.from({ length: count }, (_, j) => ({
    x: prepareKnotValues(knots, samples.map((points) => points[j]!.x), smooth),
    y: prepareKnotValues(knots, samples.map((points) => points[j]!.y), smooth),
  }));
  return (at) => readers.map(({ x, y }) => ({ x: x(at), y: y(at) }));
}
