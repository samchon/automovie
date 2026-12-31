import type {
  AutoMovieVector2Tuple,
  IAutoMovieConstructionLoft,
  IAutoMovieVector2,
} from "@automovie/interface";

import type { ILoftLoop } from "../construction-profile/ILoftLoop";
import { readLoftLoop } from "../construction-profile/readLoftLoop";
import { shareLoftGuide } from "../construction-profile/shareLoftGuide";
import type { IMonotoneCubic } from "../monotone-cubic/IMonotoneCubic";
import { prepareMonotone } from "../monotone-cubic/prepareMonotone";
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
  };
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
