import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypePadelCourt } from "../../models/sport/court/AutoMovieArchetypePadelCourt";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { withReference } from "../authored-measures/withReference";
import { PADEL_COURT_REFERENCE } from "./PADEL_COURT_REFERENCE";
import { PADEL_COURT_UNITS } from "./PADEL_COURT_UNITS";
import { declarePadelCourt } from "./declarePadelCourt";

/** Declare a padel court, the International Padel Federation's unless sizes are stated. */
export function createPadelCourtArchetype(
  params: AutoMovieArchetypePadelCourt.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePadelCourt.Affordance,
  Dimension
> {
  return declarePadelCourt(
    withReference<Dimension>(
      {
        family: "padelCourt",
        units: PADEL_COURT_UNITS,
        seed,
        fixed: params,
        limits: {
          ...authoredLimits<Dimension>(PADEL_COURT_UNITS, {
            mass: "Weigh the complete assembly in kilograms.",
          }),
          endFence: {
            required: true,
            minimum: "wall",
            maximum: null,
            open: "minimum",
            unit: "m",
            source: "The fence at the ends rises above the high walls.",
          },
          fence: {
            required: true,
            minimum: "step",
            maximum: null,
            open: "minimum",
            unit: "m",
            source: "The fence along the sides rises above the low walls.",
          },
          openingHeight: {
            required: true,
            minimum: 0,
            maximum: "fence",
            open: "both",
            unit: "m",
            source: "The fence closes over the opening.",
          },
        },
        constraints: [
          {
            terms: { net: 1, netBand: -1 },
            minimum: 0,
            reason: "The net's band is part of its height.",
          },
          {
            terms: { netEnd: 1, net: -1 },
            minimum: 0,
            reason: "The net sags to its middle.",
          },
          {
            terms: { postHeight: 1, netEnd: -1 },
            minimum: 0,
            reason: "The posts hold the net's upper edge.",
          },
          {
            terms: { length: 1, panel: -4, openingWidth: -1 },
            minimum: 0,
            reason: "The opening lies between the walls.",
          },
          {
            terms: { mesh: 1, wire: -1 },
            minimum: 0,
            reason: "The fence is open between its wires.",
          },
          {
            terms: { netMesh: 1, twine: -1 },
            minimum: 0,
            reason: "The net is open between its strings.",
          },
        ],
      },
      PADEL_COURT_REFERENCE,
    ),
    params,
  );
}

type Dimension = AutoMovieArchetypePadelCourt.Dimension;
