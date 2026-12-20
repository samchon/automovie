import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeBin } from "../../models/architecture/structure/AutoMovieArchetypeBin";
import { BIN_MODELS } from "../street-fixtures/BIN_MODELS";
import { BIN_UNITS } from "./BIN_UNITS";
import { declareBin } from "./declareBin";

type Dimension = AutoMovieArchetypeBin.Dimension;

const DEFAULT_MODEL: Readonly<
  Record<AutoMovieArchetypeBin.Kind, AutoMovieArchetypeBin.Model>
> = {
  wheelieBin: "240L",
  dumpster: "2yd",
};

/** Declare a two-wheeled bin or a front-load dumpster. */
export function createBinArchetype(
  params: AutoMovieArchetypeBin.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeBin.Affordance, Dimension> {
  const option = (
    kind: AutoMovieArchetypeBin.Kind,
  ): IAutoMovieModelOption<Dimension> => ({
    choices: {
      model: {
        value:
          params.model ?? (seed === undefined ? DEFAULT_MODEL[kind] : undefined),
        options: Object.fromEntries(
          Object.entries(BIN_MODELS[kind]).map(([model, figures]) => [
            model,
            { figures },
          ]),
        ),
      },
    },
  });
  return declareBin(params.kind, params.location, params.id, {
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
}
