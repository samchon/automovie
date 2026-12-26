import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeShrub } from "../../models/nature/AutoMovieArchetypeShrub";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { SHRUB_BANDS } from "./SHRUB_BANDS";
import { SHRUB_COLORS } from "./SHRUB_COLORS";
import { SHRUB_PROPORTIONS } from "./SHRUB_PROPORTIONS";
import { SHRUB_UNITS } from "./SHRUB_UNITS";
import { declareShrub } from "./declareShrub";

/** Declare a common boxwood, or a rounded shrub of the author's sizes. */
export function createShrub(
  params: AutoMovieArchetypeShrub.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeShrub.Affordance, Dimension> {
  const { location, id, source, form: stated, colors, detail, ...fixed } = params;
  const form: AutoMovieArchetypeShrub.IForm = {
    ...SHRUB_PROPORTIONS,
    ...stated,
  };
  return declareShrub(
    {
      family: "shrub",
      units: SHRUB_UNITS,
      seed,
      fixed,
      choices: {
        source: specimenChoice<Dimension>(source, SHRUB_BANDS, SHRUB_UNITS),
      },
      constraints: [
        {
          terms: { height: form.crownBase },
          minimum: 0,
          reason: "The crown begins above the ground.",
        },
        {
          terms: { width: 1 - form.stemHeart - 2 * form.stemRadius },
          minimum: 0,
          reason: "The stems end inside the crown.",
        },
      ],
    },
    location,
    id,
    form,
    { ...SHRUB_COLORS, ...colors },
    detail,
  );
}

type Dimension = AutoMovieArchetypeShrub.Dimension;
