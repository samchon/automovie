import type { IAutoMovieBodySet, IAutoMovieStagingMeeting } from "@automovie/interface";

import { during } from "../../../internal/statement/during";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";

/**
 * What two groups of bodies do to each other where they meet, from the first second to the last one.
 *
 * @param a Ids of bodies, or some of their links.
 */
export function metBy(a: readonly [string, ...string[]] | IAutoMovieBodySet, b: readonly [string, ...string[]] | IAutoMovieBodySet, law: IAutoMovieStagingMeeting["law"]): IAutoMovieStagingMeeting {
  const [one, two] = [a, b].map((group): IAutoMovieBodySet => ("bodies" in group ? group : { bodies: group })) as [IAutoMovieBodySet, IAutoMovieBodySet];
  return { type: "meeting", id: `${one.bodies.join(" ")} meets ${two.bodies.join(" ")}`, location: here(), during: during(STAGE_START, null), a: one, b: two, law };
}
