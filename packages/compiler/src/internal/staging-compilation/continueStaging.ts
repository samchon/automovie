import type { IAutoMovieResolvedBody, IAutoMovieResolvedStaging, IAutoMovieStagedState } from "@automovie/interface";

import { startFromState } from "./startFromState";

/**
 * Let a staging go on from the state of an earlier motion.
 *
 * A body takes over the place, the values and the speeds of the body that had its id and its rig there,
 * when it states no start and exists from the begin on. Every other one begins as it is declared.
 *
 * @returns The same staging when no body goes on.
 */
export function continueStaging(staging: IAutoMovieResolvedStaging, state: IAutoMovieStagedState | null): IAutoMovieResolvedStaging {
  if (state === null) return staging;
  const bodies: readonly IAutoMovieResolvedBody[] = staging.bodies.map((body) => {
    if (body.start !== null || body.from !== 0) return body;
    const before: IAutoMovieStagedState["bodies"][number] | undefined = state.bodies.find(
      ({ id, rig }) => id === body.id && rig.digest === body.rig.digest,
    );
    const start: IAutoMovieResolvedBody.IStart | null = before === undefined ? null : startFromState(before);
    return start === null ? body : { ...body, start };
  });
  return bodies.every((body, index) => body === staging.bodies[index]) ? staging : { ...staging, bodies };
}
