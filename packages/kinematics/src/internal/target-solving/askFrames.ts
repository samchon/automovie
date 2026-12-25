import type {
  AutoMovieStagingRank,
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { ITimed } from "../leg-solving/ITimed";
import { nameSecond } from "../staging-opening/nameSecond";
import type { IAskedFrame } from "./IAskedFrame";

/**
 * State wanted frames as goals of one second, in a staging of their own.
 *
 * They stand behind all statements in their order, so the first one has the number of statements of
 * `timed`. No number of another statement or moment changes.
 *
 * @param part What the name of the answer ends with.
 */
export function askFrames(
  timed: ITimed,
  second: number,
  asked: readonly IAskedFrame[],
  part: string,
): IAutoMovieStagingResult<ITimed> {
  const { passes, staging, schedule } = timed;
  const moment: number = schedule.seconds.length;
  const weakest: AutoMovieStagingRank = 1 + Math.max(
    0, ...staging.statements.map(({ rank }) => rank ?? 0), ...asked.map((
      { rank },
    ) => rank ?? 0),
  );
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
  const reads: IAutoMovieStagingResult<IAutoMovieResolvedReads> = passes.findReads(
    `${staging.staging.id}/${nameSecond(timed, second)}/${part}`,
    { staging: wished },
  );
  if (!reads.success) return reads;
  return {
    success: true,
    value: {
      ...timed,
      staging: wished,
      reads: reads.value,
      schedule: {
        ...schedule,
        seconds: Float64Array.of(...schedule.seconds, second),
      },
    },
  };
}
