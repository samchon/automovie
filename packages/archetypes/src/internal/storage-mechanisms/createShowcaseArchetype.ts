import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeShowcase } from "../../models/furniture/AutoMovieArchetypeShowcase";
import { SHOWCASE_MODELS } from "./SHOWCASE_MODELS";
import { SHOWCASE_UNITS } from "./SHOWCASE_UNITS";

/** Both catalogue entries' "20" deep x 38" high", metres. */
const DEPTH: number = 20 * AutoMovieArchetypeUnits.INCH;
const HEIGHT: number = 38 * AutoMovieArchetypeUnits.INCH;

/** A closed display case from a Full Vision catalogue entry. */
export function createShowcaseArchetype(
  params: AutoMovieArchetypeShowcase.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeShowcase.Affordance,
  AutoMovieArchetypeShowcase.Dimension
> {
  const length = { dimension: "length" } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "showcase",
    name: params.model ? `glass showcase ${params.model}` : "glass showcase",
    draw: {
      family: "showcase",
      units: SHOWCASE_UNITS,
      seed,
      choices: {
        model: {
          value: params.model ?? (seed === undefined ? "PW/SC482" : undefined),
          options: {
            "PW/SC482": { figures: SHOWCASE_MODELS["PW/SC482"] },
            "PW/SC702": { figures: SHOWCASE_MODELS["PW/SC702"] },
          },
        },
      },
    },
    parts: [
      {
        id: "case",
        shape: { type: "box", width: length, height: HEIGHT, depth: DEPTH },
        color: "#d9e4e8",
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "case", align: { y: "min" } } },
    ],
    sites: [
      {
        id: "top",
        kind: "surface",
        at: { part: "case", align: { y: "max" } },
        width: length,
        depth: DEPTH,
      },
      {
        id: "edge",
        kind: "ledge",
        at: { part: "case", align: { y: "max", z: "max" } },
        length,
      },
    ],
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "glass",
    },
  };
}
