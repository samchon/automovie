import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSignPost } from "../../models/architecture/structure/AutoMovieArchetypeSignPost";
import { pickSizes } from "../authored-measures/pickSizes";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { foreignSizes } from "../authored-measures/foreignSizes";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { STREET_FIXTURE_BANDS } from "./STREET_FIXTURE_BANDS";
import { STREET_FIXTURE_MODELS } from "./STREET_FIXTURE_MODELS";
import { STREET_FIXTURE_UNITS } from "./STREET_FIXTURE_UNITS";
import type { StreetFixtureDimension } from "./StreetFixtureDimension";
import { declareSignPost } from "./declareSignPost";

/** Declare a sign on its post. */
export function createSignPostArchetype(
  params: AutoMovieArchetypeSignPost.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeSignPost.Affordance, Dimension> {
  return declareSignPost(
    {
      family: "streetFixture",
      units: STREET_FIXTURE_UNITS,
      seed,
      fixed: pickSizes<Dimension, number>(params, Object.keys(STREET_FIXTURE_UNITS) as Dimension[]),
      bands: STREET_FIXTURE_BANDS.signPost,
      limits: {
        mass: authoredLimit("kg", "The fixture has a mass."),
        blankThickness: authoredLimit("m", "The fixture has this length."),
      },
      choices: {
        parts: foreignSizes(STREET_FIXTURE_UNITS, [
          "height",
          "diameter",
          "head",
          "blankThickness",
          "mass",
        ]),
        source: specimenChoice<Dimension>(
          params.source,
          {},
          STREET_FIXTURE_UNITS,
          undefined,
          {
            fixes: ["head"],
            choices: {
              model: {
                value: params.model,
                options: STREET_FIXTURE_MODELS.signPost,
              },
            },
          },
        ),
      },
    },
    params,
  );
}
type Dimension = StreetFixtureDimension;
