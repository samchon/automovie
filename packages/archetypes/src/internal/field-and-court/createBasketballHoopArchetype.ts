import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeBasketballHoop } from "../../models/sport/court/AutoMovieArchetypeBasketballHoop";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { BASKETBALL_HOOP_BANDS } from "./BASKETBALL_HOOP_BANDS";
import { BASKETBALL_HOOP_UNITS } from "./BASKETBALL_HOOP_UNITS";
import { declareBasketballHoop } from "./declareBasketballHoop";

type Dimension = AutoMovieArchetypeBasketballHoop.Dimension;

/** Declare a basketball hoop, the rules' own or its author's. */
export function createBasketballHoopArchetype(
  params: AutoMovieArchetypeBasketballHoop.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeBasketballHoop.Affordance, Dimension> {
  const { hold: _hold, basket: _basket, mesh: _mesh, pole: _pole, drop: _drop, sizes, ...fixed } = params;
  return declareBasketballHoop(
    {
      family: "basketballHoop",
      units: BASKETBALL_HOOP_UNITS,
      seed,
      fixed,
      limits: {
        mass: authoredLimit("kg", "Weigh the complete assembly in kilograms."),
      },
      choices: {
        sizes: specimenChoice<Dimension>(
          sizes,
          BASKETBALL_HOOP_BANDS,
          BASKETBALL_HOOP_UNITS,
        ),
      },
    },
    params,
  );
}
