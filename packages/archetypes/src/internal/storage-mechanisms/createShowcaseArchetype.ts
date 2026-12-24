import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeShowcase } from "../../models/furniture/AutoMovieArchetypeShowcase";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { withReference } from "../authored-measures/withReference";
import { SHOWCASE_FITS } from "./SHOWCASE_FITS";
import { SHOWCASE_MODELS } from "./SHOWCASE_MODELS";
import { SHOWCASE_REFERENCE } from "./SHOWCASE_REFERENCE";
import { SHOWCASE_UNITS } from "./SHOWCASE_UNITS";
import { declareShowcase } from "./declareShowcase";

/** A glass display case of a catalogue's or an author's length and weight. */
export function createShowcaseArchetype(
  params: AutoMovieArchetypeShowcase.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeShowcase.Affordance,
  Dimension
> {
  return declareShowcase(
    params,
    withReference<Dimension>(
      {
        family: "showcase",
        units: SHOWCASE_UNITS,
        seed,
        fixed: params,
        constraints: SHOWCASE_FITS,
        choices: {
          model: {
            value: params.model,
            options: {
              "PW/SC482": { figures: SHOWCASE_MODELS["PW/SC482"] },
              "PW/SC702": { figures: SHOWCASE_MODELS["PW/SC702"] },
              specimen: {
                limits: authoredLimits<Dimension>(SHOWCASE_UNITS, {
                  length: "Measure the case along its counter.",
                  mass: "Weigh the empty case.",
                }),
              },
            },
          },
        },
      },
      SHOWCASE_REFERENCE,
    ),
  );
}

type Dimension = AutoMovieArchetypeShowcase.Dimension;
