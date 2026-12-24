import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeRoundabout } from "../../models/architecture/structure/AutoMovieArchetypeRoundabout";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { touching } from "../contact-surfaces/touching";
import { authoredDraw } from "../device-parts/authoredDraw";
import { ROUNDABOUT_UNITS } from "./ROUNDABOUT_UNITS";

type Dimension = AutoMovieArchetypeRoundabout.Dimension;

/** The spindle a roundabout's disc turns on. */
export function declareRoundabout(
  params: AutoMovieArchetypeRoundabout.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRoundabout.Affordance,
  Dimension
> {
  const { radius, height, deck, spindleRadius, mass } = params;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "roundabout",
    name: "roundabout",
    draw: authoredDraw<Dimension>(
      "roundabout",
      ROUNDABOUT_UNITS,
      { radius, height, deck, spindleRadius, mass },
      undefined,
      [
        {
          terms: { height: 1, deck: -1 },
          minimum: 0.001,
          reason: "The platform turns above the ground.",
        },
        {
          terms: { radius: 1, spindleRadius: -1 },
          minimum: 0,
          reason: "The spindle stands inside the platform.",
        },
      ],
    ),
    parts: [
      {
        id: "spindle",
        color: "#555555",
        shape: {
          type: "strut",
          radius: quantity<Dimension>("spindleRadius"),
          from: { part: null },
          to: {
            part: null,
            offset: {
              y: difference(
                quantity<Dimension>("height"),
                quantity<Dimension>("deck"),
              ),
            },
          },
        },
      },
    ],
    sites: touching([
      {
        id: "bearing",
        kind: "socket",
        at: { part: "spindle", align: { y: "max" } },
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "steel" },
  };
}
