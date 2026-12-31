import { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { INumberRates } from "./INumberRates";
import { slopeVariation } from "./slopeVariation";

/**
 * Bound what a table gives for a number, linear between its rows, and its first to fourth rate.
 *
 * A table without rounds keeps its value beyond the outer rows. One that repeats goes on by whole rounds.
 */
export function tableVariation(
  table: IAutoMovieResolvedRig.IRows,
  { begin, least, greatest, rates }: INumberRates,
): Float64Array {
  const { rows, repeats } = table;
  const last: number = rows.length - 2;
  const round: number = rows[last]! - rows[0]!;
  const slopes: number[] = [];
  // From any place on, two rounds hold every row that one round of the number can meet.
  const first: number = repeats ? Math.floor((least - rows[0]!) / round) : 0;
  const count: number = repeats ? 2 : 1;
  for (let turn: number = first; turn < first + count; ++turn)
    for (let row: number = 0; row < last; row += 2) {
      const [from, to]: readonly [number, number] = [rows[row]! + turn * round, rows[row + 2]! + turn * round];
      const meets: boolean = least === greatest
        ? from <= least && least <= to
        : from < greatest && least < to;
      if (meets || greatest - least >= round)
        slopes.push((rows[row + 3]! - rows[row + 1]!) / (rows[row + 2]! - rows[row]!));
    }
  if (!repeats && (least < rows[0]! || greatest > rows[last]!)) slopes.push(0);
  let steepest: number = 0;
  for (const slope of slopes) steepest = Math.max(steepest, Math.abs(slope));
  const { value } = AutoMovieGeometryRigRoomOperations.sumOf(
    {
      type: "sum",
      coordinates: Int32Array.of(0),
      factors: Float64Array.of(1),
      tables: [table],
      least: 0,
      most: 0,
    },
    [begin],
  );
  return slopeVariation(slopes, Math.abs(value) + steepest * (greatest - least), rates);
}
