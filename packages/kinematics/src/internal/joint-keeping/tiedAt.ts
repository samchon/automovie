import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPieces,
} from "@automovie/interface";

import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import type { ITimed } from "../leg-solving/ITimed";
import { followTies } from "./followTies";

/**
 * Give what the stated couplings in force remember at a second, from the movement before it.
 *
 * One whose movement is not known that far has no entry. The solve then leaves it out and tells
 * so at its statement.
 *
 * @param active Numbers of the statements in force there.
 * @param ties The ties of the same pieces, followed for more seconds than this one. They count while
 *   nothing of the staging was changed for this second.
 */
export function tiedAt(
  timed: Pick<ITimed, "passes" | "staging" | "reads" | "schedule" | "tracks">,
  pieces: readonly IAutoMovieResolvedPieces[],
  active: Int32Array,
  second: number,
  side: AutoMovieCompilerSide,
  ties?: ReturnType<typeof followTies>,
): readonly AutoMovieKinematicsStatementMeasuring.ITied[] {
  const { staging, tracks } = timed;
  const couplings: readonly number[] = Array.from(active).filter(
    (statement) => staging.statements[statement]!.statement.type === "coupling",
  );
  if (couplings.length === 0) return [];
  const isShared: boolean = ties !== undefined &&
    ties.staging === staging &&
    ties.tracks === tracks &&
    second <= ties.until;
  const { tiedAt: read } = isShared ? ties! : followTies(timed, pieces, second);
  return couplings.flatMap((statement) => read(statement, second, side) ?? []);
}
