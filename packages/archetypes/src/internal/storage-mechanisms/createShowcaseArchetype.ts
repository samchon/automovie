import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeShowcase } from "../../models/furniture/AutoMovieArchetypeShowcase";
import { modelChoice } from "../authored-measures/modelChoice";
import { withReference } from "../authored-measures/withReference";
import { dressModel } from "../detail-forms/dressModel";
import { SHOWCASE_DRESS } from "./SHOWCASE_DRESS";
import { SHOWCASE_FITS } from "./SHOWCASE_FITS";
import { SHOWCASE_MODELS } from "./SHOWCASE_MODELS";
import { SHOWCASE_REFERENCE } from "./SHOWCASE_REFERENCE";
import { SHOWCASE_UNITS } from "./SHOWCASE_UNITS";
import { declareShowcase } from "./declareShowcase";

/** A glass display case of a catalogue's or an author's length and weight. */
export function createShowcaseArchetype(
  { detail, ...params }: AutoMovieArchetypeShowcase.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeShowcase.Affordance,
  Dimension
> {
  return dressModel(
    declareShowcase(
      params,
      withReference<Dimension>(
        {
          family: "showcase",
          units: SHOWCASE_UNITS,
          seed,
          fixed: params,
          constraints: SHOWCASE_FITS,
          choices: {
            model: modelChoice<Dimension>(
              params.model,
              SHOWCASE_MODELS,
              SHOWCASE_UNITS,
              {
                length: "Measure the case along its counter.",
                mass: "Weigh the empty case.",
              },
            ),
          },
        },
        SHOWCASE_REFERENCE,
      ),
    ),
    detail,
    SHOWCASE_DRESS,
  );
}

type Dimension = AutoMovieArchetypeShowcase.Dimension;
