import type { IAutoMovieStagingResult } from "@automovie/interface";

import { AutoMovieKinematicsRankedProgram } from "../../services/AutoMovieKinematicsRankedProgram";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseRow } from "./IPoseRow";
import type { IPoseState } from "./IPoseState";
import { roomRank } from "./roomRank";

/**
 * Ask one wish alone at a finished pose, while all that is stronger and all others of its own
 * rank keep what they have reached.
 *
 * What then presses is what holds the wish back. The rows are straight only near the pose, so
 * it is asked within one step of the solve. Without that bound a turn by several whole turns
 * could seem to serve the wish, and nothing would press.
 *
 * @param rank Place of the rank of the wish.
 * @param wish All rows of the wish in that rank.
 */
export function pressWish(
  { freedoms }: Pick<IPoseProblem, "freedoms">,
  { rows, ease, box }: Pick<IPoseState, "rows" | "ease" | "box">,
  rank: number,
  wish: readonly IPoseRow[],
): IAutoMovieStagingResult<IPressedWish> {
  const size: number = freedoms.length;
  // What other rows imply holds nothing back. Its load belongs to them and to the joints behind them.
  const stronger: readonly (readonly IPoseRow[])[] = rows.slice(0, rank + 1).map(
    (own, place) =>
      own.filter(
        (row: IPoseRow): boolean => row.implied !== true && (place < rank || !wish.includes(row)),
      ),
  );
  const ask = (
    asked: readonly IPoseRow[],
    keeps: boolean,
  ): AutoMovieKinematicsRankedProgram.IRank => {
    const matrix: Float64Array = new Float64Array(size * asked.length);
    asked.forEach(({ change }: IPoseRow, index: number): void =>
      matrix.set(change, size * index),
    );
    return {
      matrix,
      weights: Float64Array.from(asked, ({ weight }): number => weight),
      lower: Float64Array.from(asked, ({ lower }): number => (keeps
        ? Math.min(lower, 0)
        : lower)),
      upper: Float64Array.from(asked, ({ upper }): number => (keeps
        ? Math.max(upper, 0)
        : upper)),
    };
  };
  const room: AutoMovieKinematicsRankedProgram.IRank = roomRank(
    freedoms,
    box,
    1,
    new Float64Array(size),
  );
  const program = AutoMovieKinematicsRankedProgram.solve({
    size,
    weights: ease.bends,
    start: null,
    rounds: Math.max(200, 10 * (size + rows.flat().length)),
    ranks: [
      room,
      ...stronger.map((asked) => ask(asked, true)),
      ask(wish, false),
    ],
  });
  return program.success
    ? { success: true, value: { room, stronger, program: program.value } }
    : program;
}

/** A wish that was asked alone. */
interface IPressedWish {
  /** The first rank of the program: what the ranges and one step leave. */
  readonly room: AutoMovieKinematicsRankedProgram.IRank;

  /** The rows of the ranks between the room and the wish, in their order. */
  readonly stronger: readonly (readonly IPoseRow[])[];

  /** The answer. Its last rank is the wish. */
  readonly program: AutoMovieKinematicsRankedProgram.IStep;
}
