import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeLadder } from "../../models/architecture/structure/AutoMovieArchetypeLadder";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { countLimit } from "../authored-measures/countLimit";
import { LADDER_BANDS } from "./LADDER_BANDS";
import { LADDER_LEANS } from "./LADDER_LEANS";
import { LADDER_UNITS } from "./LADDER_UNITS";
import { declareLadder } from "./declareLadder";

/** Declare an aluminium ladder with its feet on the floor. */
export function createLadderArchetype(
  params: AutoMovieArchetypeLadder.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeLadder.Affordance,
  AutoMovieArchetypeLadder.Dimension
> {
  const { rungs, spacing, width, rungDiameter, mass } = params;
  const across = {
    width: authoredLimit<AutoMovieArchetypeLadder.Dimension>(
      "m",
      "The rungs are clear between the rails.",
    ),
  };
  const draw: IAutoMovieModelDraw<AutoMovieArchetypeLadder.Dimension> = {
    family: "ladder",
    units: LADDER_UNITS,
    ...(seed === undefined ? {} : { seed }),
    fixed: {
      rungs,
      lean: params.lean ?? LADDER_LEANS[params.kind],
      spacing,
      width,
      rungDiameter,
      mass,
    },
    limits: {
      lean: {
        minimum: 0,
        maximum: 1,
        open: "maximum",
        unit: "",
        source: "A ladder rises from its foot toward the wall.",
      },
      rungs: countLimit(1, "A ladder has rungs."),
      rungDiameter: {
        required: true,
        minimum: 0,
        maximum: null,
        open: "minimum",
        unit: "m",
        source: "A positive rung and rail diameter",
      },
      mass: {
        required: true,
        minimum: 0,
        maximum: null,
        open: "minimum",
        unit: "kg",
        source: "A positive ladder mass per rung",
      },
    },
    choices: {
      kind: {
        value: params.kind,
        options: {
          fixed: { bands: LADDER_BANDS.fixed, limits: across },
          leaning: { bands: LADDER_BANDS.leaning, limits: across },
        },
      },
    },
  };
  return declareLadder(params, draw);
}
