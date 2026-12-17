import { AutoMovieCoreModelCompiler } from "@automovie/core";

import type { AutoMovieArchetypeCat } from "../../animals/domestic/AutoMovieArchetypeCat";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { CAT_BODY_REFERENCE } from "./CAT_BODY_REFERENCE";
import { QUADRUPED_UNITS } from "./QUADRUPED_UNITS";
import { buildCatBody } from "./buildCatBody";
import { declareQuadrupedAnimal } from "./declareQuadrupedAnimal";

/** Draw and compile one bare adult domestic cat. */
export function createCatArchetype(
  params: AutoMovieArchetypeCat.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeQuadrupedBody.Bone,
  AutoMovieArchetypeQuadrupedBody.Dimension
> {
  const { withers, girth, mass } = CAT_BODY_REFERENCE;
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "cat",
    units: QUADRUPED_UNITS,
    seed,
    choices: {
      cohort: {
        options: {
          adult: {
            figures: {
              withersHeight: withers,
              girth,
              ...(params.mass === undefined ? { mass } : {}),
            },
          },
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareQuadrupedAnimal({
      id: params.id,
      name: "adult domestic cat prototype",
      dimensions: dimensions.value,
      mass: params.mass,
      body: buildCatBody(),
      foot: "paw",
      fragments: [],
    }),
  );
}
