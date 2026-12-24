import { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import type { ILegTies } from "./ILegTies";
import { carryBodyTies } from "./carryBodyTies";

/**
 * What the ties of all bodies remember in the poses in which these are declared, which is the state
 * in which the first leg is played.
 *
 * @returns `null` where the ties of every body always bind.
 */
export function firstTies(
  { staging, bodies }: Pick<IAutoMovieResolvedStaging, "staging" | "bodies">,
): ILegTies | null {
  const states: ILegTies["states"] = new Map(
    bodies.flatMap((body) => {
      const { id, rig, start } = body;
      const first = carryBodyTies(
        body,
        null,
        start?.values ?? rig.coordinates.map(({ rest }) => rest),
        staging.tolerance,
      );
      // Only a rig whose ties can change is another one while they are engaged.
      return AutoMovieGeometryRigRoomOperations.engageTies(rig, first) === rig
        ? []
        : [[id, first] as const];
    }),
  );
  return states.size === 0 ? null : { states, changes: [], isRead: false };
}
