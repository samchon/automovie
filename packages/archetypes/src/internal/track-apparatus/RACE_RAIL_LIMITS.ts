import type { AutoMovieArchetypeRaceRail } from "../../models/sport/field/AutoMovieArchetypeRaceRail";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { RACE_RAIL_UNITS } from "./RACE_RAIL_UNITS";

/** What a race rail cannot be without, each above zero. */
export const RACE_RAIL_LIMITS = authoredLimits<AutoMovieArchetypeRaceRail.Dimension>(
  RACE_RAIL_UNITS,
  {
    lap: "A lap runs once round the rail.",
    mass: "Weigh the complete assembly in kilograms.",
    radius: "The oval turns at both ends.",
    height: "The rail lies above the ground.",
    post: "A post is a round bar.",
    spacing: "The posts stand apart.",
  },
);
