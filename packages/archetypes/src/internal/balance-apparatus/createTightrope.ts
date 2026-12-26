import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeTightrope } from "../../models/gym/AutoMovieArchetypeTightrope";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { TIGHTROPE_UNITS } from "./TIGHTROPE_UNITS";
import { declareTightrope } from "./declareTightrope";

/** Declare a tightrope or slackline between two posts. */
export function createTightrope(
  params: AutoMovieArchetypeTightrope.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeTightrope.Affordance,
  AutoMovieArchetypeTightrope.Dimension
> {
  const { id, location, colors, ...fixed } = params;
  return declareTightrope(
    {
      family: "tightrope",
      units: TIGHTROPE_UNITS,
      seed,
      fixed,
      limits: authoredLimits<AutoMovieArchetypeTightrope.Dimension>(TIGHTROPE_UNITS, {
        height: "The wire hangs over the floor.",
        span: "The two posts stand apart.",
        diameter: "The wire has a thickness.",
        mass: "The apparatus has a weight.",
        postRadius: "A post is a round bar.",
        overhang: "The wire is held beyond each post.",
        ...(params.sag === undefined ? {} : { sag: "The wire gives under its walker." }),
      }),
    },
    { id, location, colors, sag: params.sag },
  );
}
