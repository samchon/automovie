import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeStartingGate } from "../../models/sport/field/AutoMovieArchetypeStartingGate";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { countLimit } from "../authored-measures/countLimit";
import { withReference } from "../authored-measures/withReference";
import { STARTING_GATE_REFERENCE } from "./STARTING_GATE_REFERENCE";
import { STARTING_GATE_UNITS } from "./STARTING_GATE_UNITS";
import { declareStartingGate } from "./declareStartingGate";

type Dimension = AutoMovieArchetypeStartingGate.Dimension;

/** Declare a horse-racing starting gate. */
export function createStartingGateArchetype(
  params: AutoMovieArchetypeStartingGate.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStartingGate.Affordance,
  Dimension
> {
  return declareStartingGate(
    withReference<Dimension>(
      {
        family: "startingGate",
        units: STARTING_GATE_UNITS,
        seed,
        fixed: params,
        limits: {
          stalls: countLimit<Dimension>(1, "A gate has stalls."),
          ...authoredLimits<Dimension>(STARTING_GATE_UNITS, {
            mass: "Weigh the complete assembly in kilograms.",
            depth: "A stall is as long as a horse needs.",
            height: "The frame stands over the horses.",
            doorHeight: "The doors have a height.",
            doorFoot: "The doors hang clear of the ground.",
            partition: "A partition has a thickness.",
            leafThickness: "A door leaf has a thickness.",
          }),
          swing: {
            ...authoredLimit<Dimension>("degrees", "A door opens, at most flat against its neighbour."),
            maximum: 180,
          },
        },
      },
      STARTING_GATE_REFERENCE,
    ),
    params,
  );
}
