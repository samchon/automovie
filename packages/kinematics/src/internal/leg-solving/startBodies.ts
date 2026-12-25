import type { IAutoMovieResolvedBody } from "@automovie/interface";

import type { ITimed } from "./ITimed";

/**
 * The same staging with other starts for some of its bodies.
 *
 * Its seconds, its phases and its steps stay. They hang on when a body begins and never on where.
 *
 * @param starts The new starts, by the number of the body.
 */
export function startBodies(
  timed: ITimed,
  starts: ReadonlyMap<number, IAutoMovieResolvedBody.IStart>,
): ITimed {
  if (starts.size === 0) return timed;
  const { staging } = timed;
  return {
    ...timed,
    staging: {
      ...staging,
      bodies: staging.bodies.map((one, body): IAutoMovieResolvedBody => {
        const start: IAutoMovieResolvedBody.IStart | undefined = starts.get(
          body,
        );
        return start === undefined ? one : { ...one, start };
      }),
    },
  };
}
