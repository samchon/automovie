import { AutoMovieCoreModelCompiler } from "@automovie/core";

import type { AutoMovieArchetypeHandhold } from "../../models/architecture/structure/AutoMovieArchetypeHandhold";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { HANDHOLD_BANDS } from "./HANDHOLD_BANDS";
import { HANDHOLD_STRAPS } from "./HANDHOLD_STRAPS";
import { HANDHOLD_UNITS } from "./HANDHOLD_UNITS";
import type { IHandholdChoices } from "./IHandholdChoices";
import { declareHandhold } from "./declareHandhold";

/** Draw and compile an upright grab pole or a hanging strap. */
export function createHandholdArchetype(
  params: AutoMovieArchetypeHandhold.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeHandhold.Affordance,
  AutoMovieArchetypeHandhold.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeHandhold.Dimension,
    IHandholdChoices
  >({
    family: "handhold",
    units: HANDHOLD_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind,
        options: {
          pole: { bands: HANDHOLD_BANDS.pole },
          strap: {
            bands: HANDHOLD_BANDS.strap,
            choices: {
              strap: { value: params.strap, options: HANDHOLD_STRAPS },
            },
          },
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareHandhold(dimensions.value, params.id),
  );
}
