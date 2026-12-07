import "@automovie/engine";

import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeStick } from "../../sport/AutoMovieArchetypeStick";

/*
 * The sport-stick draw and contacts shared by the individual shape producers.
 */
/**
 * The units of the recorded stick dimensions.
 */
export const STICK_BUILD_UNITS: Readonly<
  Record<
    AutoMovieArchetypeStick.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  length: "m",
  head: "m",
  reach: "m",
  width: "m",
  depth: "m",
  mass: "kg",
};
