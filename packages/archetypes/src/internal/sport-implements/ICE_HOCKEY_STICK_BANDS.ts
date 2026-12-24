import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeIceHockeyStick } from "../../models/sport/equipment/AutoMovieArchetypeIceHockeyStick";

/**
 * The ice hockey stick read.
 */
const STICK_IIHF_SOURCE: string = "IIHF Official Rule Book 2026/27, Rule 10.1: no stick longer than 1.63 m from the heel to the end of the shaft, the blade at most 32.0 cm from the heel and 5.0 to 7.6 cm wide (https://test.rulebook.iihf.com/documents/rule-book-2026-27/10); the shaft at most 3 cm wide and 2.5 cm thick in the older Rule 222 (https://stats.iihf.com/hockey/rules/img/sec2.pdf)";

/** The size of an ice hockey stick that its rule gives as a range. */
export const ICE_HOCKEY_STICK_BANDS: Readonly<
  Partial<Record<AutoMovieArchetypeIceHockeyStick.Dimension, IAutoMovieModelBand>>
> = {
  head: AutoMovieArchetypeBand.metres(0.05, 0.076, STICK_IIHF_SOURCE),
};
