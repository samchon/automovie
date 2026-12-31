import type {
  AutoMovieVector2Tuple,
  IAutoMovieConstructionLoft,
  IAutoMovieVector2,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { ILoftLoop } from "../construction-profile/ILoftLoop";
import { readLoftLoop } from "../construction-profile/readLoftLoop";
import { shareLoftGuide } from "../construction-profile/shareLoftGuide";
import type { IMonotoneCubic } from "../monotone-cubic/IMonotoneCubic";
import { prepareMonotone } from "../monotone-cubic/prepareMonotone";
import { writeMonotoneSlopes } from "../monotone-cubic/writeMonotoneSlopes";
import type { IDrawnEnclosure } from "./IDrawnEnclosure";
import type { IDrawnLine } from "./IDrawnLine";
import type { IDrawnLoop } from "./IDrawnLoop";

/**
 * Carry the outlines of a loop's sections along the stations for a drawing.
 *
 * The line of each phase keeps between two neighbouring marks what both state, so a
 * level stretch stays level beside a slope. A guide moves the lines at its own stations.
 */
export function prepareDrawnLoop(
  loop: IAutoMovieConstructionLoft.ILoop,
  preRead?: ILoftLoop,
): IDrawnLoop | string {
  const read: ILoftLoop | string = preRead ?? readLoftLoop(loop);
  if (typeof read === "string") return read;
  const { stations, outlines, knots } = read;
  // Carry exact millimetre stations and section indices once so passes(phase) never searches
  // stations or suffers (station / 1000) * 1000 rounding drift.
  const entries: IMarkEntry[] = stations.map(
    (mm: number, stationIndex: number): IMarkEntry => ({
      mark: mm / 1000,
      mm,
      stationIndex,
    }),
  );
  const seenGuideMarks: Set<number> = new Set();
  for (const { points } of loop.guides ?? []) {
    for (const { station } of points) {
      if (seenGuideMarks.has(station)) continue;
      seenGuideMarks.add(station);
      entries.push({ mark: station, mm: 1000 * station, stationIndex: -1 });
    }
  }
  entries.sort((a: IMarkEntry, b: IMarkEntry): number => a.mm - b.mm);
  const marks: readonly number[] = entries.map(({ mark }) => mark);
  const markMm: readonly number[] = entries.map(({ mm }) => mm);
  const plain = (phase: number): readonly AutoMovieVector2Tuple[] =>
    outlines.map((outline) => outline.at(phase, phase)[0]);
  // How far each guide leads its knot away from the line through the sections alone.
  const guides = read.guides.map((guide) => {
    const line: ILine = join(stations, plain(guide.joint));
    const ways = [
      ...stations.map((station) => ({ station, way: [0, 0] as AutoMovieVector2Tuple })),
      ...guide.points.map(({ station, point: [x, y] }) => {
        const [u, v] = line.at(station);
        return { station, way: [x - u, y - v] as AutoMovieVector2Tuple };
      }),
    ].sort((a, b) => a.station - b.station);
    return { guide, way: join(ways.map(({ station }) => station), ways.map((
      { way },
    ) => way)) };
  });
  const passes = (phase: number): readonly AutoMovieVector2Tuple[] => {
    const sections: readonly AutoMovieVector2Tuple[] = plain(phase);
    if (guides.length === 0) return sections;
    const line: ILine = join(stations, sections);
    const shares: readonly number[] = guides.map(
      ({ guide }): number => shareLoftGuide(guide, phase, phase)[0],
    );
    return entries.map(({ mm, stationIndex }): AutoMovieVector2Tuple => {
      if (stationIndex >= 0) return sections[stationIndex]!;
      const sum: AutoMovieVector2Tuple = line.at(mm);
      for (let g: number = 0; g < guides.length; ++g) {
        const share: number = shares[g]!;
        const [x, y] = guides[g]!.way.at(mm);
        sum[0] += share * x;
        sum[1] += share * y;
      }
      return sum;
    });
  };
  function through(mm: readonly AutoMovieVector2Tuple[]): IDrawnLine {
    const line: ILine = join(markMm, mm);
    return Object.assign(
      (station: number): IAutoMovieVector2 => inMetres(line.at(1000 * station)),
      {
        // Millimetres for each millimetre are metres for each metre.
        slope: (station: number): IAutoMovieVector2 => {
          const [x, y]: AutoMovieVector2Tuple = line.slope(1000 * station);
          return { x, y };
        },
      },
    );
  }
  return {
    marks,
    knots,
    column: (phase) => {
      const mm: readonly AutoMovieVector2Tuple[] = passes(phase);
      let line: IDrawnLine | undefined;
      return {
        points: mm.map(inMetres),
        get line() {
          line ??= through(mm);
          return line;
        },
      };
    },
    line: (phase) => through(passes(phase)),
    enclose,
  };

  /**
   * An end has the secant to the mark beside it as its slope. That mark states a cubic of the
   * phase where it is a section's, and a box about the interpolated places where it is a guide's.
   */
  function enclose(end: "first" | "last", from: number, to: number): IDrawnEnclosure {
    const shift: number = Math.floor((from + to) / 2);
    const within: number = (from + to) / 2 - shift;
    const third: number = (to - from) / 3;
    const sections: readonly (readonly AutoMovieVector2Tuple[])[] = outlines.map(
      (outline): AutoMovieVector2Tuple[] => {
        const [[x0, y0], [u0, v0]] = outline.at(from - shift, within);
        const [[x1, y1], [u1, v1]] = outline.at(to - shift, within);
        return [
          [x0, y0],
          [x0 + third * u0, y0 + third * v0],
          [x1 - third * u1, y1 - third * v1],
          [x1, y1],
        ];
      },
    );
    const low: number = end === "first" ? 0 : entries.length - 2;
    const own: number = entries[end === "first" ? low : low + 1]!.stationIndex;
    const beside: IMarkEntry = entries[end === "first" ? low + 1 : low]!;
    const place: readonly AutoMovieVector2Tuple[] = sections[own]!;
    const box = beside.stationIndex >= 0
      ? undefined
      : boxAt(beside.mm, sections, [from - shift, to - shift], within);
    const other: readonly AutoMovieVector2Tuple[] = box === undefined
      ? sections[beside.stationIndex]!
      : place.map((): AutoMovieVector2Tuple =>
        [(box.min[0] + box.max[0]) / 2, (box.min[1] + box.max[1]) / 2]);
    const rise: number = markMm[low + 1]! - markMm[low]!;
    const sign: 1 | -1 = end === "first" ? 1 : -1;
    return {
      place: place.map(([x, y]): AutoMovieVector2Tuple => [x / 1000, y / 1000]),
      drift: place.map(([x, y], i): AutoMovieVector2Tuple =>
        [(sign * (other[i]![0] - x)) / rise, (sign * (other[i]![1] - y)) / rise]),
      radius: box === undefined
        ? 0
        : hypotBinary64(box.max[0] - box.min[0], box.max[1] - box.min[1]) / 2 / rise,
    };
  }

  /** Bounds of the places at a guide's station, millimetres. */
  function boxAt(
    mm: number,
    sections: readonly (readonly AutoMovieVector2Tuple[])[],
    ends: readonly number[],
    within: number,
  ): { readonly min: AutoMovieVector2Tuple; readonly max: AutoMovieVector2Tuple } {
    let i: number = 0;
    while (i + 2 < stations.length && stations[i + 1]! <= mm) ++i;
    const width: number = stations[i + 1]! - stations[i]!;
    const t: number = (mm - stations[i]!) / width;
    const h00: number = (1 + 2 * t) * (1 - t) * (1 - t);
    const h01: number = t * t * (3 - 2 * t);
    const h10: number = width * t * (1 - t) * (1 - t);
    const h11: number = width * t * t * (t - 1);
    const min: AutoMovieVector2Tuple = [0, 0];
    const max: AutoMovieVector2Tuple = [0, 0];
    for (const c of [0, 1] as const) {
      const near: readonly [number, number] = rangeOf(sections[i]!.map((point) => point[c]));
      const far: readonly [number, number] = rangeOf(sections[i + 1]!.map((point) => point[c]));
      const first: readonly [number, number] = slopeRange(sections, c, i);
      const second: readonly [number, number] = slopeRange(sections, c, i + 1);
      // Only the last basis is negative, so its bounds change sides.
      min[c] = h00 * near[0] + h01 * far[0] + h10 * first[0] + h11 * second[1];
      max[c] = h00 * near[1] + h01 * far[1] + h10 * first[1] + h11 * second[0];
    }
    for (const { guide, way } of guides) {
      // A quintic step is monotone between two joints, so its ends bound it.
      const share: readonly [number, number] = rangeOf(
        ends.map((phase) => shareLoftGuide(guide, phase, within)[0]),
      );
      const lead: AutoMovieVector2Tuple = way.at(mm);
      for (const c of [0, 1] as const) {
        const reach: readonly [number, number] = rangeOf([share[0] * lead[c], share[1] * lead[c]]);
        min[c] += reach[0];
        max[c] += reach[1];
      }
    }
    return { min, max };
  }

  /**
   * Bounds of the slope that the line has at a station. The limiter of two secants never
   * falls while either of them rises, so the bounds of the secants give its own.
   */
  function slopeRange(
    sections: readonly (readonly AutoMovieVector2Tuple[])[],
    c: 0 | 1,
    k: number,
  ): readonly [number, number] {
    const secant = (j: number): readonly [number, number] => rangeOf(sections[j]!.map(
      (point, i) => (sections[j + 1]![i]![c] - point[c]) / (stations[j + 1]! - stations[j]!),
    ));
    if (k === 0) return secant(0);
    if (k === stations.length - 1) return secant(k - 1);
    const before: readonly [number, number] = secant(k - 1);
    const after: readonly [number, number] = secant(k);
    const limit = (a: number, b: number): number => {
      const slopes: Float64Array = new Float64Array(3);
      writeMonotoneSlopes([0, 1, 2], [0, a, a + b], 3, 0, slopes);
      return slopes[1]!;
    };
    return [limit(before[0], after[0]), limit(before[1], after[1])];
  }
}

function rangeOf(values: readonly number[]): readonly [number, number] {
  return [Math.min(...values), Math.max(...values)];
}

interface IMarkEntry {
  readonly mark: number;
  readonly mm: number;
  readonly stationIndex: number;
}

/** A line along the stations, in millimetres. */
interface ILine {
  readonly at: (station: number) => AutoMovieVector2Tuple;

  /** Millimetres that the line moves for each millimetre of station. */
  readonly slope: (station: number) => AutoMovieVector2Tuple;
}

/** Run through points at rising stations by the curve that keeps between every two of them. */
function join(
  stations: readonly number[],
  points: readonly AutoMovieVector2Tuple[],
): ILine {
  const x: IMonotoneCubic = prepareMonotone({
    knots: [...stations],
    values: points.map(([u]) => u),
  });
  const y: IMonotoneCubic = prepareMonotone({
    knots: [...stations],
    values: points.map(([, v]) => v),
  });
  return {
    at: (station) => [x.value(station), y.value(station)],
    slope: (station) => [x.slope(station), y.slope(station)],
  };
}

function inMetres([x, y]: AutoMovieVector2Tuple): IAutoMovieVector2 {
  return { x: x / 1000, y: y / 1000 };
}
