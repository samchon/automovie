import { AutoMovieCoreModelCompiler } from "@automovie/core";

import type { AutoMovieArchetypeLadder } from "../../models/architecture/structure/AutoMovieArchetypeLadder";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { ILadderChoices } from "./ILadderChoices";
import { LADDER_BANDS } from "./LADDER_BANDS";
import { LADDER_UNITS } from "./LADDER_UNITS";
import { declareLadder } from "./declareLadder";

/** Draw and compile an aluminium ladder with its feet on the floor. */
export function createLadderArchetype(
  params: AutoMovieArchetypeLadder.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeLadder.Affordance,
  AutoMovieArchetypeLadder.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeLadder.Dimension,
    ILadderChoices
  >({
    family: "ladder",
    units: LADDER_UNITS,
    seed,
    fixed: { ...params, rungs: params.rungs ?? 10 },
    choices: {
      kind: {
        value: params.kind,
        options: {
          fixed: { bands: LADDER_BANDS.fixed },
          leaning: { bands: LADDER_BANDS.leaning },
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declareLadder(dimensions.value, params.id));
}
