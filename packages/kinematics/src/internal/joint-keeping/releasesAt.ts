import type {
  AutoMovieResolvedNumbers,
  IAutoMovieMotionInterval,
  IAutoMovieStagingChangeRelease,
} from "@automovie/interface";

import type { ITimed } from "../leg-solving/ITimed";
import { statementInterval } from "../schedule-setting/statementInterval";

/** List the changes that release something of a body over all of an interval, in the order of the staging. */
export function releasesAt(
  {
    staging,
    schedule: { seconds },
  }: {
    readonly staging: ITimed["staging"];
    readonly schedule: Pick<ITimed["schedule"], "seconds">;
  },
  body: number,
  { start, end }: IAutoMovieMotionInterval,
): readonly AutoMovieResolvedNumbers<IAutoMovieStagingChangeRelease>[] {
  if (!(start < end)) return [];
  return staging.statements.flatMap(({ statement, bodies }, number) => {
    if (statement.type !== "release" || bodies[0] !== body) return [];
    const during: IAutoMovieMotionInterval = statementInterval(
      staging,
      seconds,
      number,
    );
    return during.start <= start && end <= during.end ? [statement] : [];
  });
}
