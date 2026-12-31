import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPieces,
} from "@automovie/interface";

import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import type { ITimed } from "../leg-solving/ITimed";
import type { IFollowedTie } from "../stated-ties/IFollowedTie";
import { followTie } from "../stated-ties/followTie";
import { prepareTieGround } from "../stated-ties/prepareTieGround";

/**
 * Follow each stated coupling once through a movement, for all seconds that are solved in it.
 *
 * What a tie remembers at a second comes from the movement strictly before it, so one history
 * answers every second up to the last one that is asked.
 *
 * @param until The last second that is asked.
 */
export function followTies(
  { passes, staging, reads, schedule, tracks }: Pick<ITimed, "passes" | "staging" | "reads" | "schedule" | "tracks">,
  pieces: readonly IAutoMovieResolvedPieces[],
  until: number,
): IFollowedTies {
  let surfaced: ITimed["staging"] | undefined;
  const ties: Map<number, IFollowedTie | null> = new Map();
  return {
    staging,
    tracks,
    until,
    tiedAt: (statement, second, side) => {
      let tie: IFollowedTie | null | undefined = ties.get(statement);
      if (tie === undefined) {
        surfaced ??= passes.prepareSurfaces(staging);
        tie = followTie(
          { staging: surfaced, reads, schedule, pieces, tracks },
          statement,
          prepareTieGround(surfaced, statement, passes.weighRig),
          until,
        );
        ties.set(statement, tie);
      }
      const tied: ReturnType<IFollowedTie> | null = tie?.(second, side) ?? null;
      return typeof tied === "string" ? null : tied;
    },
  };
}

/** The ties of one movement, each with its history. */
interface IFollowedTies {
  /** The staging that they were followed in. */
  readonly staging: ITimed["staging"];

  /** The tracks that they were followed with. */
  readonly tracks: ITimed["tracks"];

  /** The last second that they answer. */
  readonly until: number;

  /** What a statement remembers at a second, or `null` where it is no such tie or its movement is not known. */
  readonly tiedAt: (
    statement: number,
    second: number,
    side: AutoMovieCompilerSide,
  ) => AutoMovieKinematicsStatementMeasuring.ITied | null;
}
