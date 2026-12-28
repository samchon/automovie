import type {
  AutoMovieVector2Tuple,
  IAutoMovieConstructionLoft,
  IAutoMovieVector2,
} from "@automovie/interface";

import type { ILoftLoop } from "../construction-profile/ILoftLoop";
import { readLoftLoop } from "../construction-profile/readLoftLoop";
import { shareLoftGuide } from "../construction-profile/shareLoftGuide";
import { interpolateMonotone } from "../monotone-cubic/interpolateMonotone";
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
  const marks: readonly number[] = [...new Set([
    ...stations.map((station) => station / 1000),
    ...(loop.guides ?? []).flatMap(({ points }) => points.map(({ station }) => station)),
  ])].sort((a, b) => a - b);
  const plain = (phase: number): readonly AutoMovieVector2Tuple[] =>
    outlines.map((outline) => outline.at(phase, phase)[0]);
  // How far each guide leads its knot away from the line through the sections alone.
  const guides = read.guides.map((guide) => {
    const line: ILine = join(stations, plain(guide.joint));
    const ways = [
      ...stations.map((station) => ({ station, way: [0, 0] as AutoMovieVector2Tuple })),
      ...guide.points.map(({ station, point: [x, y] }) => {
        const [u, v] = line(station);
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
    return marks.map((mark) => {
      const at: number = stations.indexOf(1000 * mark);
      if (at >= 0) return sections[at]!;
      const sum: AutoMovieVector2Tuple = line(1000 * mark);
      for (const { guide, way } of guides) {
        const [share] = shareLoftGuide(guide, phase, phase);
        const [x, y] = way(1000 * mark);
        sum[0] += share * x;
        sum[1] += share * y;
      }
      return sum;
    });
  };
  return {
    marks,
    knots,
    passes: (phase) => passes(phase).map(inMetres),
    line: (phase) => {
      const line: ILine = join(
        marks.map((mark) => 1000 * mark),
        passes(phase),
      );
      return (station) => inMetres(line(1000 * station));
    },
  };
}

/** A line along the stations, in millimetres. */
type ILine = (station: number) => AutoMovieVector2Tuple;

/** Run through points at rising stations by the curve that keeps between every two of them. */
function join(
  stations: readonly number[],
  points: readonly AutoMovieVector2Tuple[],
): ILine {
  const x: (station: number) => number = interpolateMonotone({
    knots: [...stations],
    values: points.map(([u]) => u),
  });
  const y: (station: number) => number = interpolateMonotone({
    knots: [...stations],
    values: points.map(([, v]) => v),
  });
  return (station) => [x(station), y(station)];
}

function inMetres([x, y]: AutoMovieVector2Tuple): IAutoMovieVector2 {
  return { x: x / 1000, y: y / 1000 };
}
