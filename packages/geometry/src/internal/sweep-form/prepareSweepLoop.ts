import type {
  IAutoMovieParameterizeSweepSection,
  IAutoMovieSweepSection,
  IAutoMovieSweepSectionPolygon,
  IAutoMovieVector2,
} from "@automovie/interface";

import { locateSpan } from "../sorted-search/locateSpan";
import { countSweepColumns } from "./countSweepColumns";
import { drawSweepPolygons } from "./drawSweepPolygons";
import { parameterizeSweepSection } from "./parameterizeSweepSection";
import { readKnotShare } from "./readKnotShare";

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
  const stationCount: number = samples.length;
  const columnCount: number = samples[0]!.length;
  const stride: number = 2 * columnCount;
  const knotTable: Float64Array = Float64Array.from(knots);
  const values: Float64Array = new Float64Array(stationCount * stride);
  for (let k: number = 0; k < stationCount; ++k) {
    const row: readonly IAutoMovieVector2[] = samples[k]!;
    const base: number = k * stride;
    for (let j: number = 0; j < columnCount; ++j) {
      values[base + 2 * j] = row[j]!.x;
      values[base + 2 * j + 1] = row[j]!.y;
    }
  }
  const readRow = (station: number): IAutoMovieVector2[] => {
    const base: number = station * stride;
    const out: IAutoMovieVector2[] = new Array<IAutoMovieVector2>(columnCount);
    for (let j: number = 0; j < columnCount; ++j)
      out[j] = { x: values[base + 2 * j]!, y: values[base + 2 * j + 1]! };
    return out;
  };
  if (!smooth) {
    return (at: number): IAutoMovieVector2[] => {
      const [k, share] = readKnotShare(knotTable, at);
      if (share === 0) return readRow(k);
      const base: number = k * stride;
      const nextBase: number = (k + 1) * stride;
      const out: IAutoMovieVector2[] = new Array<IAutoMovieVector2>(columnCount);
      for (let j: number = 0; j < columnCount; ++j) {
        const ix: number = base + 2 * j;
        const nx: number = nextBase + 2 * j;
        const x0: number = values[ix]!;
        const y0: number = values[ix + 1]!;
        out[j] = {
          x: x0 + (values[nx]! - x0) * share,
          y: y0 + (values[nx + 1]! - y0) * share,
        };
      }
      return out;
    };
  }
  if (stationCount === 0)
    throw new Error("monotone interpolation needs at least one knot");
  for (let k: number = 1; k < stationCount; ++k)
    if (knotTable[k]! <= knotTable[k - 1]!)
      throw new Error(`monotone interpolation knot ${k} does not increase`);
  const slopes: Float64Array = new Float64Array(stationCount * stride);
  if (stationCount >= 2) {
    const widths: Float64Array = new Float64Array(stationCount - 1);
    for (let k: number = 0; k + 1 < stationCount; ++k)
      widths[k] = knotTable[k + 1]! - knotTable[k]!;
    for (let c: number = 0; c < stride; ++c) {
      let before: number =
        (values[stride + c]! - values[c]!) / widths[0]!;
      slopes[c] = before;
      for (let k: number = 1; k + 1 < stationCount; ++k) {
        const after: number =
          (values[(k + 1) * stride + c]! - values[k * stride + c]!) /
          widths[k]!;
        slopes[k * stride + c] =
          before > 0 !== after > 0 || before === 0 || after === 0
            ? 0
            : Math.sign(before) *
              Math.min(
                Math.abs(before + after) / 2,
                3 * Math.abs(before),
                3 * Math.abs(after),
              );
        before = after;
      }
      slopes[(stationCount - 1) * stride + c] = before;
    }
  }
  const firstKnot: number = knotTable[0]!;
  const lastKnot: number = knotTable[stationCount - 1]!;
  return (at: number): IAutoMovieVector2[] => {
    if (stationCount === 1 || at <= firstKnot) return readRow(0);
    if (at >= lastKnot) return readRow(stationCount - 1);
    const k: number = locateSpan(knotTable, at, stationCount);
    const h: number = knotTable[k + 1]! - knotTable[k]!;
    const u: number = (at - knotTable[k]!) / h;
    const u2: number = u * u;
    const u3: number = u2 * u;
    const b00: number = 2 * u3 - 3 * u2 + 1;
    const b10: number = (u3 - 2 * u2 + u) * h;
    const b01: number = -2 * u3 + 3 * u2;
    const b11: number = (u3 - u2) * h;
    const base: number = k * stride;
    const nextBase: number = (k + 1) * stride;
    const out: IAutoMovieVector2[] = new Array<IAutoMovieVector2>(columnCount);
    for (let j: number = 0; j < columnCount; ++j) {
      const ix: number = base + 2 * j;
      const nx: number = nextBase + 2 * j;
      out[j] = {
        x:
          b00 * values[ix]! +
          b10 * slopes[ix]! +
          b01 * values[nx]! +
          b11 * slopes[nx]!,
        y:
          b00 * values[ix + 1]! +
          b10 * slopes[ix + 1]! +
          b01 * values[nx + 1]! +
          b11 * slopes[nx + 1]!,
      };
    }
    return out;
  };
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
