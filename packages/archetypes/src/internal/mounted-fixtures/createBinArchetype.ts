import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieModelOption } from "@automovie/interface";

import type { AutoMovieArchetypeBin } from "../../models/architecture/structure/AutoMovieArchetypeBin";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { BIN_MODELS } from "../street-fixtures/BIN_MODELS";
import { BIN_UNITS } from "./BIN_UNITS";
import type { IBinChoices } from "./IBinChoices";
import { declareBin } from "./declareBin";

/** Select and compile a two-wheeled bin or a front-load dumpster. */
export function createBinArchetype(
  params: AutoMovieArchetypeBin.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeBin.Affordance,
  AutoMovieArchetypeBin.Dimension
> {
  const option = (
    kind: AutoMovieArchetypeBin.Kind,
  ): IAutoMovieModelOption<AutoMovieArchetypeBin.Dimension> => ({
    choices: {
      model: {
        value: params.model,
        options: Object.fromEntries(
          Object.entries(BIN_MODELS[kind]).map(([model, figures]) => [
            model,
            { figures },
          ]),
        ),
      },
    },
  });
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeBin.Dimension,
    IBinChoices
  >({
    family: "bin",
    units: BIN_UNITS,
    seed,
    choices: {
      kind: {
        value: params.kind,
        options: {
          wheelieBin: option("wheelieBin"),
          dumpster: option("dumpster"),
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declareBin(dimensions.value, params.id));
}
