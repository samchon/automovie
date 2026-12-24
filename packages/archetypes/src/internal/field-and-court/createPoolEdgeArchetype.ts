import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypePoolEdge } from "../../models/sport/field/AutoMovieArchetypePoolEdge";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { takeStatedSizes } from "../authored-measures/takeStatedSizes";
import { POOL_EDGE_BANDS } from "./POOL_EDGE_BANDS";
import { POOL_EDGE_UNITS } from "./POOL_EDGE_UNITS";
import { declarePoolEdge } from "./declarePoolEdge";

/** Declare a pool's deck edge or starting platform. */
export function createPoolEdgeArchetype(
  params: AutoMovieArchetypePoolEdge.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePoolEdge.Affordance,
  AutoMovieArchetypePoolEdge.Dimension
> {
  const { slab: _slab, kind: _kind, ...fixed } = params;
  return declarePoolEdge(takeStatedSizes<AutoMovieArchetypePoolEdge.Dimension>({
    family: "poolEdge",
    units: POOL_EDGE_UNITS,
    seed,
    limits: {
      ...authoredLimits<AutoMovieArchetypePoolEdge.Dimension>(POOL_EDGE_UNITS, {
        deck: "The deck behind the wall.",
        ledge: "The rest ledge is solid.",
      }),
      mass: { unit: "kg", minimum: 0, open: "minimum", maximum: null, required: true, source: "Weigh the complete assembly in kilograms." },
    },
    fixed,
    choices: {
      kind: {
        value: params.kind,
        options: {
          deckEdge: { bands: POOL_EDGE_BANDS.deckEdge },
          startingPlatform: {
            bands: POOL_EDGE_BANDS.startingPlatform,
            limits: authoredLimits<AutoMovieArchetypePoolEdge.Dimension>(POOL_EDGE_UNITS, {
              grip: "A hand closes round the backstroke bar.",
              handRoom: "Fingers pass between the bar and the pedestal.",
              gripHeight: "The backstroke bar stands over the water.",
            }),
            laws: {
              steepness: { operator: "-", left: 90, right: { dimension: "slope" } },
              fall: { type: "projection", length: "platformSize", angle: "steepness" },
            },
          },
        },
      },
    },
    constraints: params.kind === "deckEdge" ? [] : [
      {
        // Which of the two is the higher; the declared parts keep them apart.
        terms: { platformHeight: 1, gripHeight: -1 },
        minimum: 0,
        reason: "The backstroke grip hangs under the platform's front.",
      },
    ],
  }), params);
}
