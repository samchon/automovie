import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeBowlingPin } from "../../models/sport/equipment/AutoMovieArchetypeBowlingPin";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { BOWLING_PIN_FIGURES } from "./BOWLING_PIN_FIGURES";
import { BOWLING_PIN_MASS } from "./BOWLING_PIN_MASS";
import { BOWLING_PIN_UNITS } from "./BOWLING_PIN_UNITS";
import { declareBowlingPin } from "./declareBowlingPin";

/** Declare a ten-pin bowling pin, or a pin of the author's own sizes. */
export function createBowlingPin(
  params: AutoMovieArchetypeBowlingPin.ICreateParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeBowlingPin.Affordance, Dimension> {
  return declareBowlingPin(
    {
      family: "bowlingPin",
      units: BOWLING_PIN_UNITS,
      seed,
      fixed: params,
      constraints: [
        {
          terms: { neckHeight: 1, bellyHeight: -1 },
          minimum: 0.001,
          reason: "The neck lies above the belly.",
        },
        {
          terms: { height: 1, headDiameter: -0.5, neckHeight: -1 },
          minimum: 0.001,
          reason: "The round top begins above the neck.",
        },
      ],
      choices: {
        sizes: {
          value: params.sizes ?? "published",
          options: {
            published: {
              figures: BOWLING_PIN_FIGURES,
              bands: { mass: BOWLING_PIN_MASS },
            },
            specimen: {
              limits: authoredLimits<Dimension>(BOWLING_PIN_UNITS, {
                height: "The author's pin has a height.",
                baseDiameter: "The author's pin stands on a base.",
                bellyDiameter: "The author's pin has a belly.",
                bellyHeight: "The author's pin is widest at some height.",
                neckDiameter: "The author's pin has a neck.",
                neckHeight: "The author's pin is narrowest at some height.",
                headDiameter: "The author's pin has a round top.",
                mass: "The author's pin has a weight.",
              }),
            },
          },
        },
      },
    },
    params,
  );
}

type Dimension = AutoMovieArchetypeBowlingPin.Dimension;
