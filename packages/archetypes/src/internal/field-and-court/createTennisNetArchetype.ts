import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeTennisNet } from "../../models/sport/court/AutoMovieArchetypeTennisNet";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { TENNIS_NET_BANDS } from "./TENNIS_NET_BANDS";
import { TENNIS_NET_UNITS } from "./TENNIS_NET_UNITS";
import { declareTennisNet } from "./declareTennisNet";

type Dimension = AutoMovieArchetypeTennisNet.Dimension;

/** Declare a tennis net, the rules' own or its author's. */
export function createTennisNetArchetype(
  params: AutoMovieArchetypeTennisNet.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeTennisNet.Affordance, Dimension> {
  const { sizes, build: _build, mesh: _mesh, netDensity: _density, ...fixed } = params;
  return declareTennisNet(
    {
      family: "tennisNet",
      units: TENNIS_NET_UNITS,
      seed,
      fixed,
      limits: {
        mass: authoredLimit("kg", "Weigh the complete assembly in kilograms."),
      },
      choices: {
        sizes: specimenChoice<Dimension>(
          sizes,
          TENNIS_NET_BANDS,
          TENNIS_NET_UNITS,
        ),
      },
    },
    params,
  );
}
