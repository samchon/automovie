import { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import type { ILegTies } from "./ILegTies";

/**
 * A staging whose rigs bind as their ties do while these keep some states.
 *
 * In one leg no state changes, so what solves and checks a pose finds plain couplings alone.
 *
 * @returns The same staging without ties that can change.
 */
export function engageBodies(
  staging: IAutoMovieResolvedStaging,
  ties: Pick<ILegTies, "states"> | null,
): IAutoMovieResolvedStaging {
  if (ties === null) return staging;
  return {
    ...staging,
    bodies: staging.bodies.map((body) => {
      const states = ties.states.get(body.id);
      return states === undefined
        ? body
        : {
            ...body,
            rig: AutoMovieGeometryRigRoomOperations.engageTies(
              body.rig,
              states,
            ),
          };
    }),
  };
}
