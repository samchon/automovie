import type {
  AutoMovieStagingRank,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { ITimed } from "../leg-solving/ITimed";
import { appendReads } from "../staging-reading/appendReads";
import type { IAskedFrame } from "./IAskedFrame";

/** Keep the declaration rank scan local to a sequence of poses on the same staging. */
export function prepareFrameQuestions(
  timed: ITimed,
): (second: number, asked: readonly IAskedFrame[]) => ITimed {
  const { staging, schedule } = timed;
  const moment = schedule.seconds.length;
  let highest: AutoMovieStagingRank | undefined;
  return (second, asked) => {
    let weakest = 0;
    if (asked.some(({ rank }) => rank === null)) {
      if (highest === undefined) {
        highest = 0;
        for (const { rank } of staging.statements)
          highest = Math.max(highest, rank ?? 0);
      }
      weakest = highest;
      for (const { rank } of asked) weakest = Math.max(weakest, rank ?? 0);
      ++weakest;
    }
    const seconds = new Float64Array(moment + 1);
    seconds.set(schedule.seconds);
    seconds[moment] = second;
    const wished: IAutoMovieResolvedStaging = {
      ...staging,
      moments: [...staging.moments, { statement: null, side: "at", second, between: null, shift: 0 }],
      statements: [
        ...staging.statements,
        ...asked.map((
          { statement: number, in: within, frame, hold, rank },
        ): IAutoMovieResolvedStatement => {
          const { address, location, statement } = staging.statements[number]!;
          return {
            address,
            location,
            statement: {
              type: "goal", id: statement.id, location,
              when: { type: "moment", at: { type: "instant", id: "" } },
              aim: { type: "frame", in: { type: "world" }, frame: { type: "world" }, hold },
            },
            from: moment, to: moment, cuts: new Int32Array(0),
            frames: [within, frame],
            bodies: new Int32Array(0), sets: [], statements: new Int32Array(0), moments: Int32Array.of(moment), coordinates: [],
            rank: rank ?? weakest,
          };
        }),
      ],
    };
    return {
      ...timed,
      staging: wished,
      reads: appendReads(wished, timed.reads),
      schedule: {
        ...schedule,
        seconds,
      },
    };
  };
}
