import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsRankedProgram } from "../../services/AutoMovieKinematicsRankedProgram";
import type { IStructuredRank } from "../ranked-program/IStructuredRank";
import { checkStructuredRanks } from "../ranked-program/checkStructuredRanks";
import { solveStructuredRanks } from "../ranked-program/solveStructuredRanks";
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
  { freedoms, work }: Pick<IPoseProblem, "freedoms" | "work">,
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
  ): Extract<IStructuredRank, { readonly kind: "rows" }> => ({
    kind: "rows",
    rows: asked.map(({ change }: IPoseRow): Float64Array => change),
    weights: Float64Array.from(asked, ({ weight }): number => weight),
    lower: Float64Array.from(asked, ({ lower }): number => (keeps
      ? Math.min(lower, 0)
      : lower)),
    upper: Float64Array.from(asked, ({ upper }): number => (keeps
      ? Math.max(upper, 0)
      : upper)),
  });
  const room: Extract<IStructuredRank, { readonly kind: "room" }> = roomRank(
    freedoms,
    box,
    1,
    new Float64Array(size),
  );
  const structuredRanks: readonly IStructuredRank[] = [
    room,
    ...stronger.map((asked) => ask(asked, true)),
    ask(wish, false),
  ];
  const invalid = checkStructuredRanks({
    size,
    ranks: structuredRanks,
    weights: ease.bends,
  });
  if (invalid !== null) return invalid;
  const totalRows: number = rows.reduce((sum: number, own): number => sum + own.length, 0);
  work?.debit("operations");
  const program: AutoMovieKinematicsRankedProgram.IStep = solveStructuredRanks({
    work,
    size,
    weights: ease.bends,
    rounds: Math.max(200, 10 * (size + totalRows)),
    // Matches stepRanks: relative to the unknowns on one linearized pose step.
    tolerance: 1e-4,
    ranks: structuredRanks,
  });
  return { success: true, value: { room, stronger, program } };
}

/** A wish that was asked alone. */
interface IPressedWish {
  /** The first rank of the program: what the ranges and one step leave. */
  readonly room: Extract<IStructuredRank, { readonly kind: "room" }>;

  /** The rows of the ranks between the room and the wish, in their order. */
  readonly stronger: readonly (readonly IPoseRow[])[];

  /** The answer. Its last rank is the wish. */
  readonly program: AutoMovieKinematicsRankedProgram.IStep;
}
