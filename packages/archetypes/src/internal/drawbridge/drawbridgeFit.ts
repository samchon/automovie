import type { IAutoMovieModelConstraint } from "@automovie/interface";

import type { AutoMovieArchetypeDrawbridge } from "../../models/architecture/structure/AutoMovieArchetypeDrawbridge";

/** The pin and the gaps share the length of the leaf with the planks. */
export function drawbridgeFit(
  joint: number,
): readonly IAutoMovieModelConstraint<AutoMovieArchetypeDrawbridge.Dimension | "planks">[] {
  return [
    {
      terms: { length: 1, pin: -1, planks: { operator: "*", left: -1, right: joint } },
      minimum: 0,
      open: "minimum",
      reason: "Each plank gap must leave timber between the pin and the toe.",
    },
    {
      terms: { width: 1, beam: -3 },
      minimum: 0,
      reason: "Three beams lie side by side under the planks.",
    },
    {
      terms: { plank: 1, beamDepth: 1, pin: -0.5 },
      minimum: 0,
      reason: "The beams meet the timber that the leaf turns on.",
    },
  ];
}
