import type {
  AutoMovieResolvedNumbers,
  IAutoMovieResolvedFrame,
  IAutoMovieStagingAimFrame,
} from "@automovie/interface";

import type { ITimed } from "../leg-solving/ITimed";

/**
 * The same staging with one goal on a frame wanting something that follows from the rest.
 *
 * It is for solves alone. The report compares the movement with what was declared.
 *
 * @param statement Number of the goal. Any other statement stays as it is.
 */
export function restateAim(
  timed: ITimed,
  statement: number,
  change: (now: IAim) => IAim,
): ITimed {
  const { staging } = timed;
  return {
    ...timed,
    staging: {
      ...staging,
      statements: staging.statements.map((one, number) => {
        if (
          number !== statement || one.statement.type !== "goal" || one.statement.aim.type !== "frame"
        )
          return one;
        const [around, ...frames] = one.frames;
        const next: IAim = change({ aim: one.statement.aim, in: around! });
        return {
          ...one,
          statement: { ...one.statement, aim: next.aim },
          frames: [next.in, ...frames],
        };
      }),
    },
  };
}

/** What a goal wants, as the solves read it. */
interface IAim {
  readonly aim: AutoMovieResolvedNumbers<IAutoMovieStagingAimFrame>;

  /** The frame in which it is stated. */
  readonly in: IAutoMovieResolvedFrame;
}
