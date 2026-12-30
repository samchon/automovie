import type {
  AutoMovieResolvedNumbers,
  IAutoMovieMotionInterval,
  IAutoMovieStagingChangeRelease,
} from "@automovie/interface";

import type { ITimed } from "../leg-solving/ITimed";
import { statementInterval } from "../schedule-setting/statementInterval";
import { jointRows } from "./jointRows";

/** List the changes that release something of a body over all of an interval, in the order of the staging. */
export function releasesAt(
  timed: {
    readonly staging: ITimed["staging"];
    readonly schedule: Pick<ITimed["schedule"], "seconds">;
    readonly jointIndex?: ITimed["jointIndex"];
  },
  body: number,
  { start, end }: IAutoMovieMotionInterval,
): readonly AutoMovieResolvedNumbers<IAutoMovieStagingChangeRelease>[] {
  if (!(start < end)) return [];
  const { staging, schedule: { seconds } } = timed;
  const own = jointRows(timed).releases.get(body);
  if (!own) return [];
  return own.flatMap((number) => {
    const { statement } = staging.statements[number]!;
    if (statement.type !== "release") return [];
    const during: IAutoMovieMotionInterval = statementInterval(
      staging,
      seconds,
      number,
    );
    return during.start <= start && end <= during.end ? [statement] : [];
  });
}
