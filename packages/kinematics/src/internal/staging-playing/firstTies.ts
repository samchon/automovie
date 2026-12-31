import { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";
import { AutoMovieKinematicsTieCarrying } from "../../services/AutoMovieKinematicsTieCarrying";

/**
 * What the ties of all bodies remember in the poses in which these are declared, which is the state
 * in which the first leg is played.
 *
 * @returns `null` where the ties of every body always bind.
 */
export function firstTies(
  { staging, bodies }: Pick<IAutoMovieResolvedStaging, "staging" | "bodies">,
): AutoMovieKinematicsStepPlaying.ILegTies | null {
  const states: AutoMovieKinematicsStepPlaying.ILegTies["states"] = new Map(
    bodies.flatMap((body) => {
      const { id, rig, start } = body;
      const first = AutoMovieKinematicsTieCarrying.carry(
        body,
        start?.ties ?? null,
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
