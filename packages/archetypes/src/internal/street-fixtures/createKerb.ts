import { AutoMovieCoreModelCompiler } from "@automovie/core";

import type { AutoMovieArchetypeKerb } from "../../models/architecture/structure/AutoMovieArchetypeKerb";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { IKerbChoices } from "./IKerbChoices";
import { KERB_BANDS } from "./KERB_BANDS";
import { KERB_UNITS } from "./KERB_UNITS";
import { declareKerb } from "./declareKerb";

/** Draw and compile a road kerb or a free-standing step. */
export function createKerb(
  params: AutoMovieArchetypeKerb.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeKerb.Affordance,
  AutoMovieArchetypeKerb.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeKerb.Dimension,
    IKerbChoices
  >({
    family: "kerb",
    units: KERB_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind,
        options: {
          kerb: { bands: KERB_BANDS.kerb },
          step: { bands: KERB_BANDS.step },
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declareKerb(dimensions.value, params.id));
}
