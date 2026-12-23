import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeGate } from "../../models/architecture/building/AutoMovieArchetypeGate";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { GATE_BANDS } from "./GATE_BANDS";
import { GATE_BUILD } from "./GATE_BUILD";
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
  const { passage, width, height, length, barrier, reach, arm, wing, mass } = params;
  const sizes = (kind: AutoMovieArchetypeGate.Kind) =>
    specimenChoice<AutoMovieArchetypeGate.Dimension>(
      params.sizes,
      GATE_BANDS[kind],
      GATE_UNITS,
      undefined,
      {
        choices: { lane: { value: params.lane, options: GATE_PASSAGES[kind] } },
        fixes: ["passage"],
      },
    );
  const draw: IAutoMovieModelDraw<AutoMovieArchetypeGate.Dimension> = {
    family: "gate",
    units: GATE_UNITS,
    ...(seed === undefined ? {} : { seed }),
    fixed: { passage, width, height, length, barrier, reach, arm, wing, mass },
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
            choices: { sizes: sizes("turnstile") },
          },
          speedGate: {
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
            choices: { sizes: sizes("speedGate") },
          },
        },
      },
    },
  };
  return declareGate(params, draw, { ...GATE_BUILD, ...params.build });
}
