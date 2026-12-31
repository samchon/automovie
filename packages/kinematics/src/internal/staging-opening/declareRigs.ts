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
  if (rigs === undefined) return staging;
  let bodies: IAutoMovieResolvedStaging["bodies"][number][] | undefined;
  for (let index = 0; index < staging.bodies.length; ++index) {
    const body = staging.bodies[index]!;
    const rig = rigs[index]!;
    if (body.rig === rig) continue;
    bodies ??= staging.bodies.slice();
    bodies[index] = { ...body, rig };
  }
  return bodies === undefined ? staging : { ...staging, bodies };
}
