import type { IAutoMovieMotionProp } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeTrebuchet } from "../../siege/AutoMovieArchetypeTrebuchet";
import { swingSiegeEngineArchetype } from "../stage-mechanisms/swingSiegeEngineArchetype";

/**
 * Build the counterweight trebuchet arm's pendulum swing track from release.
 *
 * @param engine The trebuchet archetype.
 * @param start Film second at which the release pin frees the arm.
 * @returns The `arm` track with its `launch` travel set to `release`.
 */
export function swingTrebuchetArchetype(
  engine: AutoMovieArchetype<
    AutoMovieArchetypeTrebuchet.Affordance,
    AutoMovieArchetypeTrebuchet.Dimension
  >,
  start: number,
): IAutoMovieMotionProp.ITrack<AutoMovieArchetypeTrebuchet.Affordance> {
  return swingSiegeEngineArchetype(engine, start);
}
