import { AutoMovieEngineFilmTolerance } from "@automovie/engine";
import type { AutoMovieAffordanceKind } from "@automovie/interface";

import type { IHumanObjectTravelTolerance } from "./IHumanObjectTravelTolerance";

/**
 * The tolerance of each articulation kind; none for a kind that does not
 * articulate.
 */
export const HUMAN_OBJECT_TRAVEL_TOLERANCES: Readonly<Partial<Record<AutoMovieAffordanceKind, IHumanObjectTravelTolerance>>> = {
  hinge: { within: AutoMovieEngineFilmTolerance.SITE_ATTITUDE, unit: "deg" },
  knob: { within: AutoMovieEngineFilmTolerance.SITE_ATTITUDE, unit: "deg" },
  wheel: { within: AutoMovieEngineFilmTolerance.SITE_ATTITUDE, unit: "deg" },
  crank: { within: AutoMovieEngineFilmTolerance.SITE_ATTITUDE, unit: "deg" },
  slider: { within: AutoMovieEngineFilmTolerance.SITE, unit: "m" },
  button: { within: AutoMovieEngineFilmTolerance.SITE, unit: "m" },
  pedal: { within: AutoMovieEngineFilmTolerance.SITE, unit: "m" },
  trigger: { within: AutoMovieEngineFilmTolerance.SITE, unit: "m" },
};
