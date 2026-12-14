import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import type { AutoMovieAffordanceKind } from "@automovie/interface";

import type { IHumanObjectTravelTolerance } from "./IHumanObjectTravelTolerance";

/**
 * The tolerance of each articulation kind; none for a kind that does not
 * articulate.
 */
export const HUMAN_OBJECT_TRAVEL_TOLERANCES: Readonly<Partial<Record<AutoMovieAffordanceKind, IHumanObjectTravelTolerance>>> = {
  hinge: { within: AutoMovieCoreFilmTolerance.SITE_ATTITUDE, unit: "deg" },
  knob: { within: AutoMovieCoreFilmTolerance.SITE_ATTITUDE, unit: "deg" },
  wheel: { within: AutoMovieCoreFilmTolerance.SITE_ATTITUDE, unit: "deg" },
  crank: { within: AutoMovieCoreFilmTolerance.SITE_ATTITUDE, unit: "deg" },
  slider: { within: AutoMovieCoreFilmTolerance.SITE, unit: "m" },
  button: { within: AutoMovieCoreFilmTolerance.SITE, unit: "m" },
  pedal: { within: AutoMovieCoreFilmTolerance.SITE, unit: "m" },
  trigger: { within: AutoMovieCoreFilmTolerance.SITE, unit: "m" },
};
