import type { IAutoMovieJointTurn } from "@automovie/interface";

/**
 * The angle that comes with a leading one: straight between two rows, and level
 * beyond both ends.
 *
 * @param rows At least one, `at` rising.
 */
export function readJointTurn(
  rows: readonly IAutoMovieJointTurn.IRow[],
  at: number,
): number {
  const next: number = rows.findIndex((row): boolean => row.at >= at);
  if (next === 0) return rows[0]!.turn;
  if (next < 0) return rows[rows.length - 1]!.turn;
  const low: IAutoMovieJointTurn.IRow = rows[next - 1]!;
  const high: IAutoMovieJointTurn.IRow = rows[next]!;
  return low.turn + ((high.turn - low.turn) * (at - low.at)) / (high.at - low.at);
}
