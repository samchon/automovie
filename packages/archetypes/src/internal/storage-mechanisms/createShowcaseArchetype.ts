import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeShowcase } from "../../models/furniture/AutoMovieArchetypeShowcase";
import { SHOWCASE_MODELS } from "./SHOWCASE_MODELS";
import { SHOWCASE_UNITS } from "./SHOWCASE_UNITS";

interface IChoices {
  model: AutoMovieArchetypeShowcase.Model;
}

/** Both catalogue entries' "20" deep x 38" high", metres. */
const DEPTH: number = 20 * AutoMovieArchetypeUnits.INCH;
const HEIGHT: number = 38 * AutoMovieArchetypeUnits.INCH;

/** A closed display case from a Full Vision catalogue entry. */
export function createShowcaseArchetype(
  params: AutoMovieArchetypeShowcase.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeShowcase.Affordance,
  AutoMovieArchetypeShowcase.Dimension
> {
  const draw: IAutoMovieModelDraw<
    AutoMovieArchetypeShowcase.Dimension,
    IChoices
  > = {
    family: "showcase",
    units: SHOWCASE_UNITS,
    seed,
    choices: {
      model: {
        value: params.model,
        options: {
          "PW/SC482": { figures: SHOWCASE_MODELS["PW/SC482"] },
          "PW/SC702": { figures: SHOWCASE_MODELS["PW/SC702"] },
        },
      },
    },
  };
  const dimensions = AutoMovieCoreModelCompiler.draw(draw);
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareShowcase(dimensions.value, params.id),
  );
}

function declareShowcase(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeShowcase.Dimension,
    IChoices
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeShowcase.Affordance,
  AutoMovieArchetypeShowcase.Dimension
> {
  const { length, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeShowcase.Dimension, number>
  >;
  return {
    id,
    name: `glass showcase ${dimensions.choices.model}`,
    dimensions,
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
    physics: { mass, material: "composite", acoustic: "glass" },
  };
}
