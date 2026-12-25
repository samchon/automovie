import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPieces,
} from "@automovie/interface";

import { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import type { ITimed } from "../leg-solving/ITimed";

/**
 * Give what the stated couplings in force remember at a second, from the movement before it.
 *
 * One whose movement is not known that far has no entry. The solve then leaves it out and tells
 * so at its statement.
 *
 * @param active Numbers of the statements in force there.
 */
export function tiedAt(
  { passes, staging: resolved, reads, schedule, tracks }: Pick<ITimed, "passes" | "staging" | "reads" | "schedule" | "tracks">,
  pieces: readonly IAutoMovieResolvedPieces[],
  active: Int32Array,
  second: number,
  side: AutoMovieCompilerSide,
): readonly AutoMovieKinematicsStatementMeasuring.ITied[] {
  const staging: ITimed["staging"] = passes.prepareSurfaces(resolved);
  return Array.from(active).flatMap(
    (statement): readonly AutoMovieKinematicsStatementMeasuring.ITied[] => {
      if (staging.statements[statement]!.statement.type !== "coupling")
        return [];
      const { value } = AutoMovieKinematicsStatementMeasuring.follow({
        staging,
        reads,
        schedule,
        pieces,
        tracks,
        statement,
        second,
        side,
      });
      return value === null ? [] : [value];
    },
  );
}
