import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypePoolEdge } from "../../models/sport/field/AutoMovieArchetypePoolEdge";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { POOL_EDGE_BANDS } from "./POOL_EDGE_BANDS";
import { POOL_EDGE_FR_SOURCE } from "./POOL_EDGE_FR_SOURCE";
import { POOL_EDGE_SLAB } from "./POOL_EDGE_SLAB";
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
  return declarePoolEdge({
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
    fixed: params,
    choices: {
      kind: {
        value: params.kind,
        options: {
          deckEdge: { bands: POOL_EDGE_BANDS.deckEdge },
          startingPlatform: {
            bands: POOL_EDGE_BANDS.startingPlatform,
            limits: {
              ...authoredLimits<AutoMovieArchetypePoolEdge.Dimension>(POOL_EDGE_UNITS, {
                grip: "A hand closes round the backstroke bar.",
                handRoom: "Fingers pass between the bar and the pedestal.",
              }),
              gripHeight: {
                unit: "m", minimum: 0.3, maximum: 0.6, required: true,
                source: `${POOL_EDGE_FR_SOURCE} FR 2.7: backstroke grips 0.3 to 0.6 m above the water`,
              },
            },
            laws: {
              steepness: { operator: "-", left: 90, right: { dimension: "slope" } },
              fall: { type: "projection", length: "platformSize", angle: "steepness" },
            },
          },
        },
      },
    },
    constraints: params.kind === "deckEdge" ? [] : [
      // @todo The compiler cannot refuse sizes at which declared parts meet.
      // A relation that keeps the bar clear of the platform replaces this sum.
      {
        terms: { platformHeight: 1, fall: -0.5, gripHeight: -1, grip: -0.5 },
        minimum: POOL_EDGE_SLAB,
        reason: "The backstroke grip hangs under the platform's front.",
      },
    ],
  }, params);
}
