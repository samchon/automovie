import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeIceHockeyStick } from "../../models/sport/equipment/AutoMovieArchetypeIceHockeyStick";
import { STICK_IIHF_SOURCE } from "./STICK_IIHF_SOURCE";

/** The size of an ice hockey stick that its rule gives as a range. */
export const ICE_HOCKEY_STICK_BANDS: Readonly<
  Partial<Record<AutoMovieArchetypeIceHockeyStick.Dimension, IAutoMovieModelBand>>
> = {
  head: AutoMovieArchetypeBand.metres(0.05, 0.076, STICK_IIHF_SOURCE),
};
