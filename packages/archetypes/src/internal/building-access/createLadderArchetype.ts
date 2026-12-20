import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeLadder } from "../../models/architecture/structure/AutoMovieArchetypeLadder";
import { LADDER_BANDS } from "./LADDER_BANDS";
import { LADDER_OSHA } from "./LADDER_OSHA";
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
  const { spacing, width, rungDiameter, mass } = params;
  const draw: IAutoMovieModelDraw<AutoMovieArchetypeLadder.Dimension> = {
    family: "ladder",
    units: LADDER_UNITS,
    ...(seed === undefined ? {} : { seed }),
    fixed: {
      rungs: params.rungs ?? 10,
      spacing,
      width,
      rungDiameter,
      mass,
    },
    limits: {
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
          fixed: {
            bands: LADDER_BANDS.fixed,
            limits: {
              width: {
                required: true,
                minimum: 0.41,
                maximum: null,
                unit: "m",
                source: `${LADDER_OSHA}(b)(4), fixed ladder rungs at least 16 in (41 cm) clear`,
              },
            },
          },
          leaning: {
            bands: LADDER_BANDS.leaning,
            limits: {
              width: {
                required: true,
                minimum: 0.29,
                maximum: null,
                unit: "m",
                source: `${LADDER_OSHA}(b)(4), portable ladder rungs at least 11.5 in (29 cm) clear`,
              },
            },
          },
        },
      },
    },
  };
  return declareLadder(params, draw);
}
