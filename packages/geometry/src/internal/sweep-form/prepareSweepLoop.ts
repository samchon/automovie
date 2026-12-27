import type {
  IAutoMovieParameterizeSweepSection,
  IAutoMovieSweepSection,
  IAutoMovieSweepSectionPolygon,
  IAutoMovieVector2,
} from "@automovie/interface";

import { countSweepColumns } from "./countSweepColumns";
import { drawSweepPolygons } from "./drawSweepPolygons";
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
  const polygonal: boolean = sections[0]!.type === "polygon";
  const polygons: IAutoMovieVector2[][] = drawSweepPolygons(
    sections.filter(isPolygon),
    deviation,
  );
  const other: number = sections.findIndex(
    (section) => isPolygon(section) !== polygonal,
  );
  const count: number = polygons[0]?.length ?? 0;
  const uneven: number = other >= 0
    ? other
    : polygons.findIndex(({ length }) => length !== count);
  if (uneven >= 0)
    throw new Error(polygonal
      ? `sweep station ${uneven} must be a polygon of ${count} corners like station 0`
      : `sweep station ${uneven} must be a curve like station 0`);
  if (polygonal && count < 3)
    throw new Error("polygon section needs at least three points");
  const samples: readonly IAutoMovieVector2[][] = polygonal
    ? polygons
    : sampleCurves(sections.map(parameterizeSweepSection), columns, deviation);
  const readers = samples[0]!.map((_, j) => ({
    x: prepareKnotValues(
      knots,
      samples.map((points) => points[j]!.x),
      smooth,
    ),
    y: prepareKnotValues(
      knots,
      samples.map((points) => points[j]!.y),
      smooth,
    ),
  }));
  return (at) => readers.map(({ x, y }) => ({ x: x(at), y: y(at) }));
}

const isPolygon = (
  section: IAutoMovieSweepSection,
): section is IAutoMovieSweepSectionPolygon =>
  section.type === "polygon";

function sampleCurves(
  curves: readonly IAutoMovieParameterizeSweepSection.IResult[],
  columns: number | undefined,
  deviation: number,
): IAutoMovieVector2[][] {
  const count: number = columns ?? countSweepColumns(curves, deviation);
  return curves.map(({ point }) =>
    Array.from({ length: count }, (_, j) => point(j / count)),
  );
}
