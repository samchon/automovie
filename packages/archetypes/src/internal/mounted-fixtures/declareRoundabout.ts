import { ROUNDABOUT_UNITS } from "./ROUNDABOUT_UNITS";
import type {
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeRoundabout } from "../../models/architecture/structure/AutoMovieArchetypeRoundabout";

/** The spindle a roundabout's disc turns on, with the ground round it. */
export function declareRoundabout(
  params: AutoMovieArchetypeRoundabout.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRoundabout.Affordance,
  AutoMovieArchetypeRoundabout.Dimension
> {
  const { radius, height, mass, deck, apron, spindleRadius, maximumHeight } = params;
  const top = height - deck;
  const side = 2 * (radius + apron);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "roundabout",
    name: "roundabout",
    draw: {
      family: "roundabout",
      units: ROUNDABOUT_UNITS,
      fixed: { radius, height, mass },
      limits: {
        height: { unit: "m", required: true, minimum: deck, open: "minimum", maximum: maximumHeight, source: "Platform installation clearance" },
        radius: { unit: "m", required: true, minimum: spindleRadius, open: "minimum", maximum: null, source: "Spindle inside the platform" },
      },
    },
    parts: [
      {
        id: "spindle",
        color: "#555555",
        shape: {
          type: "strut",
          radius: spindleRadius,
          from: { part: null },
          to: { part: null, offset: { y: top } },
        },
      },
    ],
    sites: [
      {
        id: "ground",
        kind: "surface",
        at: { part: null },
        width: side,
        depth: side,
      },
    ],
    physics: { mass, material: "steel" },
  };
}
