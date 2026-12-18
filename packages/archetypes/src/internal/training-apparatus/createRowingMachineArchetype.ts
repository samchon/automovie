import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeRowingMachine } from "../../models/gym/AutoMovieArchetypeRowingMachine";
import { ROWING_MACHINE_BANDS } from "./ROWING_MACHINE_BANDS";
import { ROWING_MACHINE_LEGS } from "./ROWING_MACHINE_LEGS";
import { ROWING_MACHINE_UNITS } from "./ROWING_MACHINE_UNITS";
import { declareRowingMachine } from "./declareRowingMachine";

/** Draw and compile a rowing machine (an ergometer). */
export function createRowingMachineArchetype(
  params: AutoMovieArchetypeRowingMachine.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeRowingMachine.Affordance,
  AutoMovieArchetypeRowingMachine.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeRowingMachine.Dimension,
    { legs: AutoMovieArchetypeRowingMachine.Legs }
  >({
    family: "rowingMachine",
    units: ROWING_MACHINE_UNITS,
    seed,
    fixed: params,
    bands: ROWING_MACHINE_BANDS,
    choices: {
      legs: {
        value: params.legs,
        options: {
          standard: { figures: ROWING_MACHINE_LEGS.standard },
          tall: { figures: ROWING_MACHINE_LEGS.tall },
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareRowingMachine(dimensions.value, params.id),
  );
}
