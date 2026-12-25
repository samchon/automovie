import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import type { ITimed } from "../leg-solving/ITimed";

/**
 * A staging with its rigs as they are declared, for whoever cuts a movement at the changes of their ties
 * by itself or keeps it beyond the leg.
 *
 * @param timed Its times, whose rigs may bind as they do in one leg.
 * @returns The same staging where no tie can change.
 */
export function declareRigs(
  { staging, rigs }: Pick<ITimed, "staging" | "rigs">,
): IAutoMovieResolvedStaging {
  return rigs === undefined
    ? staging
    : {
        ...staging,
        bodies: staging.bodies.map((body, number) => ({
          ...body,
          rig: rigs[number]!,
        })),
      };
}
