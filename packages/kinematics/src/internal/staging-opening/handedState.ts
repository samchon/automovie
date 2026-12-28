import type { IAutoMovieResolvedBody } from "@automovie/interface";
import {
  AutoMoviePhysicsLooseHanding,
  type AutoMoviePhysicsLooseSimulation,
} from "@automovie/physics";

import type { ITimed } from "../leg-solving/ITimed";

/**
 * Give the state in which an earlier motion leaves a loose part of points, or `null` where none hands it over.
 *
 * It holds at the second at which the body begins. Loose joints are left out, because the values and the
 * rates of the start tell them. A state whose memory cannot be read comes without it and says so.
 */
export function handedState(
  { staging, schedule }: Pick<ITimed, "staging" | "schedule">,
  part: AutoMoviePhysicsLooseSimulation.IPart,
  second: number,
): ReturnType<typeof AutoMoviePhysicsLooseHanding.hand> | null {
  if (part.loose === null) return null;
  const { rig, start, from }: IAutoMovieResolvedBody = staging.bodies[part.body]!;
  const places: Float32Array | undefined = start?.loose?.loose[part.loose];
  // Where nobody had simulated a part, its motion has no points of it.
  if (
    places === undefined ||
    places.length === 0 ||
    rig.rig.loose![part.loose]!.type === "joints" ||
    schedule.seconds[from] !== second
  )
    return null;
  const { looseSpeeds, rest, memory } = start!.loose!;
  return AutoMoviePhysicsLooseHanding.hand({
    // The statements and the seconds of the earlier motion are not those of this staging.
    continues: false,
    state: {
      part,
      places: Float64Array.from(places),
      speeds: Float64Array.from(looseSpeeds?.[part.loose] ?? new Float32Array(places.length)),
      rest: rest?.[part.loose] ?? null,
      memory: memory?.[part.loose]?.data ?? new Float64Array(0),
    },
  });
}
