import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeTightrope } from "../../models/gym/AutoMovieArchetypeTightrope";
import { TIGHTROPE_UNITS } from "./TIGHTROPE_UNITS";
import { declareTightrope } from "./declareTightrope";

/** Declare a tightrope or slackline between two posts; its wire does not sag. */
export function createTightrope(
  params: AutoMovieArchetypeTightrope.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeTightrope.Affordance,
  AutoMovieArchetypeTightrope.Dimension
> {
  const { id, location, ...fixed } = params;
  return declareTightrope(
    {
      family: "tightrope",
      units: TIGHTROPE_UNITS,
      seed,
      fixed,
      limits: {
        height: {
          required: true,
          minimum: 0,
          maximum: null,
          open: "minimum",
          unit: "m",
          source: "Measured height of the installed apparatus.",
        },
        span: {
          required: true,
          minimum: 0,
          maximum: null,
          open: "minimum",
          unit: "m",
          source: "Measured span of the installed apparatus.",
        },
        diameter: {
          required: true,
          minimum: 0,
          maximum: null,
          open: "minimum",
          unit: "m",
          source: "Measured diameter of the installed apparatus.",
        },
        mass: {
          required: true,
          minimum: 0,
          maximum: null,
          open: "minimum",
          unit: "kg",
          source: "Measured mass of the installed apparatus.",
        },
        postRadius: {
          required: true,
          minimum: 0,
          maximum: null,
          open: "minimum",
          unit: "m",
          source: "Measured postRadius of the installed apparatus.",
        },
        overhang: {
          required: true,
          minimum: 0,
          maximum: null,
          open: "minimum",
          unit: "m",
          source: "Measured overhang of the installed apparatus.",
        },
      },
    },
    { id, location },
  );
}
