import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypePoolEdge } from "../../models/sport/field/AutoMovieArchetypePoolEdge";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { foreignSizes } from "../authored-measures/foreignSizes";
import { projected } from "../authored-measures/projected";
import { quantity } from "../authored-measures/quantity";
import { withReference } from "../authored-measures/withReference";
import { POOL_EDGE_BANDS } from "./POOL_EDGE_BANDS";
import { POOL_EDGE_UNITS } from "./POOL_EDGE_UNITS";
import { declarePoolEdge } from "./declarePoolEdge";

type Dimension = AutoMovieArchetypePoolEdge.Dimension;

/** Declare a pool's deck edge, with a starting platform on it where it has one. */
export function createPoolEdgeArchetype(
  params: AutoMovieArchetypePoolEdge.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypePoolEdge.Affordance, Dimension> {
  const { wall, platform } = POOL_EDGE_BANDS;
  const limits = authoredLimits<Dimension>(POOL_EDGE_UNITS, {
    deck: "The deck behind the wall.",
    ledge: "The rest ledge is solid.",
    mass: "Weigh the complete assembly in kilograms.",
  });
  if (!params.platform)
    return declarePoolEdge(
      {
        family: "poolEdge",
        units: POOL_EDGE_UNITS,
        seed,
        fixed: params,
        bands: wall,
        limits,
        choices: {
          parts: foreignSizes<Dimension>(POOL_EDGE_UNITS, [
            ...(Object.keys(wall) as Dimension[]),
            ...(Object.keys(limits) as Dimension[]),
          ]),
        },
      },
      params,
    );
  return declarePoolEdge(
    withReference<Dimension>(
      {
        family: "poolEdge",
        units: POOL_EDGE_UNITS,
        seed,
        fixed: params,
        bands: { ...wall, ...platform },
        limits: {
          ...limits,
          ...authoredLimits<Dimension>(POOL_EDGE_UNITS, {
            grip: "A hand closes round the backstroke bar.",
            handRoom: "Fingers pass between the bar and the pedestal.",
            gripHeight: "The backstroke bar stands over the water.",
          }),
        },
        laws: {
          steepness: difference(90, quantity<Dimension>("slope")),
          fall: projected("platformSize", "steepness"),
        },
        constraints: [
          {
            // Which of the two is the higher; the declared parts keep them apart.
            terms: { platformHeight: 1, gripHeight: -1 },
            minimum: 0,
            reason: "The backstroke grip hangs under the platform's front.",
          },
        ],
      },
      // The thickness of the platform's top is an estimate.
      { slab: 0.04 },
    ),
    params,
  );
}
