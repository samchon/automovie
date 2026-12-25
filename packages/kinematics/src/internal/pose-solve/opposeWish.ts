import type {
  IAutoMovieStagingOpponent,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { AutoMovieKinematicsRankedProgram } from "../../services/AutoMovieKinematicsRankedProgram";
import type { IPoseBox } from "./IPoseBox";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseRow } from "./IPoseRow";
import type { IPoseState } from "./IPoseState";
import { readOpponents } from "./readOpponents";
import { roomRank } from "./roomRank";

/**
 * Tell what stands against a missed wish at a finished pose.
 *
 * The wish is asked alone, while all that is stronger and all others of its own rank keep what
 * they have reached. What then presses is what holds it back. The rows are straight only near
 * the pose, so it is asked within one step of the solve. Without that bound a turn by several
 * whole turns could seem to serve the wish, and nothing would be named.
 *
 * @param rank Place of the rank of the wish.
 * @param wish All rows of the wish in that rank.
 */
export function opposeWish(
  { props, freedoms }: IPoseProblem,
  { rows, ease, box }: IPoseState,
  rank: number,
  wish: readonly IPoseRow[],
): IAutoMovieStagingResult<readonly IAutoMovieStagingOpponent[]> {
  const size: number = freedoms.length;
  if (size === 0) return { success: true, value: [] };
  const { statements } = props.staging;
  const { statement: own } = wish[0]!;
  const stronger: readonly (readonly IPoseRow[])[] = [
    ...rows.slice(0, rank),
    rows[rank]!.filter((row: IPoseRow): boolean => !wish.includes(row)),
  ];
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
  if (!program.success) return program;
  if (
    program.value.missed.at(-1)!.every((miss: number): boolean => Math.abs(miss) <= NOTHING)
  )
    return { success: true, value: [] };

  const nameOf = (
    { statement, limit }: IPoseRow,
  ): IAutoMovieStagingOpponent | null =>
    statement < 0
      ? limit
      : statement === own
        ? null
        : { type: "statement", statement: statements[statement]!.address };
  return {
    success: true,
    value: readOpponents([
      [
        ...freedoms.map((_: IPoseProblem.IFreedom, unknown: number) => {
          const change: Float64Array = new Float64Array(size);
          change[unknown] = 1;
          // Where the step ends before the range does, no limit stands there.
          const [least, most] = [room.lower[unknown] === box.least[unknown], room.upper[unknown] === box.most[unknown]];
          return { change, behind: [least ? box.limits[unknown]! : null, most ? box.limits[size + unknown]! : null] as const };
        }),
        ...box.lines.map(({ terms, limit }: IPoseBox.ILine) => {
          const change: Float64Array = new Float64Array(size);
          for (const [unknown, share] of terms)
            change[unknown] = change[unknown]! + share;
          return { change, behind: [null, limit] as const };
        }),
      ],
      ...stronger.map((asked) => asked.map((row: IPoseRow) => ({ change: row.change, behind: [nameOf(row), nameOf(row)] as const }))),
    ], program.value, ease.bends),
  };
}

/** Tolerances below which nothing is missed any more. */
const NOTHING: number = 1e-6;
