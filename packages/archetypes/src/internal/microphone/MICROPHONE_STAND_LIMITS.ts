import type { IAutoMovieModelLimit } from "@automovie/interface";

import type { AutoMovieArchetypeMicrophone } from "../../models/music/AutoMovieArchetypeMicrophone";
import { authoredLimit } from "../authored-measures/authoredLimit";

/** Limits of a floor stand's sizes that no maker publishes. */
export const MICROPHONE_STAND_LIMITS: Readonly<
  Partial<
    Record<
      AutoMovieArchetypeMicrophone.Dimension,
      IAutoMovieModelLimit<AutoMovieArchetypeMicrophone.Dimension>
    >
  >
> = {
  lower: authoredLimit("m", "Diameter of the lower tube."),
  upper: {
    required: true,
    unit: "m",
    minimum: 0,
    maximum: "lower",
    open: "both",
    source: "The upper tube slides inside the lower one.",
  },
  leg: authoredLimit("m", "Diameter of a leg."),
  hub: authoredLimit("m", "Height of the hub the legs spread from."),
  baseHeight: authoredLimit("m", "Height of the round base."),
  overlap: authoredLimit(
    "m",
    "Tube engagement at maximum height and exposed length at minimum height.",
  ),
  clip: authoredLimit("m", "Height of the clip that holds the microphone."),
  clipWidth: authoredLimit(
    "m",
    "Width of the clip that holds the microphone.",
  ),
  tilt: {
    required: true,
    unit: "degrees",
    minimum: 0,
    maximum: 90,
    open: "maximum",
    source:
      "The clamp turns the boom from level up or down, and never onto the tube it stands on.",
  },
};
