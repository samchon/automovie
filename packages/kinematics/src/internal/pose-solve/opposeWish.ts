import type {
  IAutoMovieStagingOpponent,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IPoseBox } from "./IPoseBox";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseRow } from "./IPoseRow";
import type { IPoseState } from "./IPoseState";
import { pressWish } from "./pressWish";
import { readOpponents } from "./readOpponents";

/**
 * Tell what stands against a missed wish at a finished pose.
 *
 * @param rank Place of the rank of the wish.
 * @param wish All rows of the wish in that rank.
 */
export function opposeWish(
  problem: IPoseProblem,
  state: IPoseState,
  rank: number,
  wish: readonly IPoseRow[],
): IAutoMovieStagingResult<readonly IAutoMovieStagingOpponent[]> {
  const { props, freedoms } = problem;
  const { ease, box } = state;
  const size: number = freedoms.length;
  if (size === 0) return { success: true, value: [] };
  const { statements } = props.staging;
  const { statement: own } = wish[0]!;
  const pressed = pressWish(problem, state, rank, wish);
  if (!pressed.success) return pressed;
  const { room, stronger, program } = pressed.value;
  if (
    program.missed.at(-1)!.every((miss: number): boolean => Math.abs(miss) <= NOTHING)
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
    ], program, ease.bends),
  };
}

/** Tolerances below which nothing is missed any more. */
const NOTHING: number = 1e-6;
