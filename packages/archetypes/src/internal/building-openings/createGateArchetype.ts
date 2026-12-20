import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeGate } from "../../models/architecture/building/AutoMovieArchetypeGate";
import { GATE_BANDS } from "./GATE_BANDS";
import { GATE_PASSAGES } from "./GATE_PASSAGES";
import { GATE_UNITS } from "./GATE_UNITS";
import { declareGate } from "./declareGate";

/** Declare a turnstile or a speed gate. */
export function createGateArchetype(
  params: AutoMovieArchetypeGate.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeGate.Affordance,
  AutoMovieArchetypeGate.Dimension
> {
  const { width, height, length, barrier, reach, arm, wing, mass } = params;
  const draw: IAutoMovieModelDraw<AutoMovieArchetypeGate.Dimension> = {
    family: "gate",
    units: GATE_UNITS,
    ...(seed === undefined ? {} : { seed }),
    fixed: { width, height, length, barrier, reach, arm, wing, mass },
    limits: {
      mass: {
        required: true,
        minimum: 0,
        maximum: null,
        open: "minimum",
        unit: "kg",
        source: "Positive authored gate mass",
      },
    },
    choices: {
      kind: {
        value: params.kind,
        options: {
          turnstile: {
            bands: GATE_BANDS.turnstile,
            choices: {
              lane: { value: params.lane, options: GATE_PASSAGES.turnstile },
            },
          },
          speedGate: {
            bands: GATE_BANDS.speedGate,
            limits: {
              wing: {
                required: true,
                minimum: 0,
                maximum: null,
                open: "minimum",
                unit: "m",
                source: "Positive authored speed-gate wing thickness",
              },
            },
            choices: {
              lane: { value: params.lane, options: GATE_PASSAGES.speedGate },
            },
          },
        },
      },
    },
  };
  return declareGate(params, draw);
}
