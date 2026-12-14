import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeTrebuchet } from "../../siege/AutoMovieArchetypeTrebuchet";
import { launchSiegeEngineArchetype } from "../stage-mechanisms/launchSiegeEngineArchetype";

/**
 * Compute the stone's model-space launch origin and tangential velocity at
 * the trebuchet arm's release travel.
 *
 * @param engine The trebuchet archetype.
 * @param rate Arm angular rate at release, degrees per second.
 * @returns The pouch origin and tangential release velocity in model metres.
 */
export function launchTrebuchetArchetype(
  engine: AutoMovieArchetype<
    AutoMovieArchetypeTrebuchet.Affordance,
    AutoMovieArchetypeTrebuchet.Dimension
  >,
  rate: number,
): AutoMovieArchetypeTrebuchet.ILaunch {
  return launchSiegeEngineArchetype(engine, rate);
}
