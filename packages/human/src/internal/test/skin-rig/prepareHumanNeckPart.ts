import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinSketch } from "../../profile-loft/IHumanSkinSketch";

/**
 * Keep the rows near the neck, with their original places and sharp lines.
 * Heights are millimetres above the ground. The two margins leave the closing
 * points outside the join. A chart counts the retained rows from zero and
 * runs around them in shares of their mean chord perimeter.
 */
export function prepareHumanNeckPart(part: IHumanSkinSketch, low: number, high: number) {
  const middles: AutoMovieVector3Tuple[] = part.rows.map((row) => row.reduce<AutoMovieVector3Tuple>(
    ([x, y, z], one) => [x + one[0] / row.length, y + one[1] / row.length, z + one[2] / row.length], [0, 0, 0]));
  const kept: number[] = middles.flatMap(([, y], i) => (y > low - 40 && y < high + 20 ? [i] : []));
  if (kept.length < 2) throw new RangeError(`Only ${kept.length} rows at the neck.`);
  const rows = kept.map((i) => part.rows[i]!);
  const sketch: IHumanSkinSketch = {
    ...part, rows, places: part.places && kept.map((i) => part.places![i]!),
    start: middles[kept[0]!]!, end: middles[kept.at(-1)!]!,
    turns: part.turns?.flatMap(({ row, points }) => {
      const index: number = kept.indexOf(row);
      return index < 0 ? [] : [{ row: index, points }];
    }),
  };
  // The mean chords depend on which rows were kept. Only a failed
  // measurement needs to locate its chart between the original columns.
  const phases: number[] = [0];
  const locate = (station: number, turn: number) => {
    const width = rows[0]!.length;
    for (let j = phases.length - 1; j < width; ++j) {
      let mean: number = 0;
      for (const row of rows) {
        const a = row[j]!;
        const b = row[(j + 1) % width]!;
        mean += AutoMovieGeometryMath.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / rows.length;
      }
      phases.push(phases[j]! + mean);
    }
    const around = (turn - Math.floor(turn)) * phases[width]!;
    const column = phases.findIndex((length) => length > around) - 1;
    if (column < 0) throw new RangeError(`No chord for turn ${turn}.`);
    const row = (index: number) => index < 0 ? "start" : index >= kept.length ? "end" : kept[index]!;
    return {
      rows: [row(Math.floor(station)), row(Math.ceil(station))],
      columns: [column, (column + 1) % width],
    };
  };
  return { sketch, locate };
}
