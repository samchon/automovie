import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeBin } from "../../models/architecture/structure/AutoMovieArchetypeBin";
import { BIN_MODELS } from "../street-fixtures/BIN_MODELS";
import { BIN_LIMITS } from "./BIN_LIMITS";
import { BIN_ROWS } from "./BIN_ROWS";
import { BIN_SIZES } from "./BIN_SIZES";
import { BIN_UNITS } from "./BIN_UNITS";
import { declareDumpster } from "./declareDumpster";
import { declareWheeledBin } from "./declareWheeledBin";

type Dimension = AutoMovieArchetypeBin.Dimension;

/** What each kind of container is built from. */
const PRODUCERS = {
  wheelieBin: declareWheeledBin,
  dumpster: declareDumpster,
} as const;

/** Declare a two-wheeled bin or a front-load dumpster. */
export function createBinArchetype(
  params: AutoMovieArchetypeBin.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeBin.Affordance, Dimension> {
  const { kind, model, location, id, ...fixed } = params;
  const option = (
    name: AutoMovieArchetypeBin.Kind,
  ): IAutoMovieModelOption<Dimension> => ({
    limits: BIN_LIMITS[name],
    choices: {
      model: {
        value: model,
        options: Object.fromEntries(
          Object.entries(BIN_MODELS[name]).map(([row, figures]) => [
            row,
            { figures },
          ]),
        ),
      },
    },
  });
  return PRODUCERS[kind](location, id, {
    family: "bin",
    units: BIN_UNITS,
    seed,
    fixed: { ...BIN_SIZES[kind], ...fixed },
    choices: {
      kind: {
        value: kind,
        options: {
          wheelieBin: option("wheelieBin"),
          dumpster: option("dumpster"),
        },
      },
    },
    constraints: BIN_ROWS[kind],
  });
}
