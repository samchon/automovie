import { AutoMovieCoreModelCompiler } from "@automovie/core";

import type { AutoMovieArchetypeGate } from "../../models/architecture/building/AutoMovieArchetypeGate";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { GATE_BANDS } from "./GATE_BANDS";
import { GATE_PASSAGES } from "./GATE_PASSAGES";
import { GATE_UNITS } from "./GATE_UNITS";
import type { IGateChoices } from "./IGateChoices";
import { declareGate } from "./declareGate";

/** Draw and compile a turnstile or a speed gate. */
export function createGateArchetype(
  params: AutoMovieArchetypeGate.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeGate.Affordance,
  AutoMovieArchetypeGate.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeGate.Dimension,
    IGateChoices
  >({
    family: "gate",
    units: GATE_UNITS,
    seed,
    fixed: params,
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
            choices: {
              lane: { value: params.lane, options: GATE_PASSAGES.speedGate },
            },
          },
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declareGate(dimensions.value, params.id));
}
