import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeLadder } from "../../models/architecture/structure/AutoMovieArchetypeLadder";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { countLimit } from "../authored-measures/countLimit";
import { takeStatedSizes } from "../authored-measures/takeStatedSizes";
import { LADDER_BANDS } from "./LADDER_BANDS";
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
      spacing,
      width,
      rungDiameter,
      mass,
    },
    limits: {
      rungs: countLimit(1, "A ladder has rungs."),
      rungDiameter: {
        required: true,
        minimum: 0,
        maximum: null,
        open: "minimum",
        unit: "m",
        source: "Positive authored rung and rail diameter",
      },
      mass: {
        required: true,
        minimum: 0,
        maximum: null,
        open: "minimum",
        unit: "kg",
        source: "Positive authored ladder mass per rung",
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
  return declareLadder(params, takeStatedSizes(draw));
}
