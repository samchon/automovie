import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeVolleyballNet } from "../../models/sport/court/AutoMovieArchetypeVolleyballNet";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { VOLLEYBALL_NET_BANDS } from "./VOLLEYBALL_NET_BANDS";
import { VOLLEYBALL_NET_CLASSES } from "./VOLLEYBALL_NET_CLASSES";
import { VOLLEYBALL_NET_UNITS } from "./VOLLEYBALL_NET_UNITS";
import { declareVolleyballNet } from "./declareVolleyballNet";

type Dimension = AutoMovieArchetypeVolleyballNet.Dimension;

/** Declare a volleyball net, the rules' own or its author's. */
export function createVolleyballNetArchetype(
  params: AutoMovieArchetypeVolleyballNet.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeVolleyballNet.Affordance, Dimension> {
  // The competition is a choice, not a dimension.
  const {
    net, sizes, build: _build, mesh: _sheet, netDensity: _density, postDiameter: _post, meshDepth: _mesh,
    antennaRadius: _antenna, ...fixed
  } = params;
  return declareVolleyballNet(
    {
      family: "volleyballNet",
      units: VOLLEYBALL_NET_UNITS,
      seed,
      fixed,
      limits: {
        mass: authoredLimit("kg", "Weigh the complete assembly in kilograms."),
      },
      choices: {
        sizes: specimenChoice<Dimension>(
          sizes,
          VOLLEYBALL_NET_BANDS,
          VOLLEYBALL_NET_UNITS,
          undefined,
          {
            choices: {
              net: {
                value: net,
                options: {
                  men: { figures: VOLLEYBALL_NET_CLASSES.men },
                  women: { figures: VOLLEYBALL_NET_CLASSES.women },
                },
              },
            },
            fixes: ["height"],
          },
        ),
      },
    },
    params,
  );
}
