import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Choose the stations of a card where a straight piece errs most.
 *
 * @reference any-hair native/src/card_geometry.cpp at 9279ff13 (Apache-2.0),
 *   `select_stations`, ported: a split where the chord leaves the hair by 0.48 mm or a
 *   piece grows longer than 9.5 mm, whichever is worse. The source refuses a card
 *   whose limit of rows leaves 1.6 mm, and here it is drawn as near as it can be.
 *
 * @param path Places along the hair.
 * @param arcs Way to each of them, metres.
 * @param limit Most stations.
 * @returns Indices of the chosen places, both ends among them.
 */
export function selectHumanHairStations(
  path: readonly AutoMovieVector3Tuple[], arcs: readonly number[], limit: number,
): number[] {
  const rows: number[] = [0, path.length - 1];
  while (rows.length < Math.min(limit, path.length)) {
    let where: number = 0;
    let chosen: number = 0;
    let error: number = rows.length < 4 ? 0 : 1;
    for (let i: number = 1; i < rows.length; ++i) {
      const low: number = rows[i - 1]!;
      const high: number = rows[i]!;
      const [a, b]: AutoMovieVector3Tuple[] = [path[low]!, path[high]!];
      const chord: AutoMovieVector3Tuple = [
        b![0] - a![0],
        b![1] - a![1],
        b![2] - a![2],
      ];
      const square: number = Math.max(
        1e-16,
        chord[0] ** 2 + chord[1] ** 2 + chord[2] ** 2,
      );
      const span: number = arcs[high]! - arcs[low]!;
      for (let j: number = low + 1; j < high; ++j) {
        const [x, y, z]: number[] = path[j]!.map(
          (value: number, axis: number): number => value - a![axis]!,
        );
        const t: number = Math.min(
          1,
          Math.max(0, (x! * chord[0] + y! * chord[1] + z! * chord[2]) / square),
        );
        const off: number = Math.hypot(
          x! - t * chord[0],
          y! - t * chord[1],
          z! - t * chord[2],
        );
        const balance: number = 2 * Math.min(arcs[j]! - arcs[low]!, arcs[high]! - arcs[j]!) /
          span;
        const score: number = Math.max(off / 0.00048, span / SPACING * balance);
        if (score > error) {
          error = score;
          where = i;
          chosen = j;
        }
      }
    }
    if (where === 0) break;
    rows.splice(where, 0, chosen);
  }
  return rows;
}

/** Longest piece at the coarsest level of the source, metres. */
const SPACING: number = 0.0095;
