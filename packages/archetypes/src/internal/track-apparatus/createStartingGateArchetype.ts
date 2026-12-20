import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeStartingGate } from "../../models/sport/field/AutoMovieArchetypeStartingGate";
import { declareStartingGate } from "./declareStartingGate";

/** Declare a horse-racing starting gate. */
export function createStartingGateArchetype(
  params: AutoMovieArchetypeStartingGate.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStartingGate.Affordance,
  AutoMovieArchetypeStartingGate.Dimension
> {
  return declareStartingGate({
      family: "startingGate",
      units: AutoMovieArchetypeStartingGate.UNITS,
      seed,
      limits: {
        mass: { unit: "kg", minimum: 0, open: "minimum", maximum: null, required: true, source: "Weigh the complete assembly in kilograms." },
        depth: { unit: "m", minimum: 0, open: "minimum", maximum: null, required: true, source: "Measure depth in metres." },
        height: { unit: "m", minimum: 0, open: "minimum", maximum: null, required: true, source: "Measure height in metres." },
        doorHeight: { unit: "m", minimum: 0, open: "minimum", maximum: null, required: true, source: "Measure doorHeight in metres." },
        doorFoot: { unit: "m", minimum: 0, open: "minimum", maximum: null, required: true, source: "Measure doorFoot in metres." },
        partition: { unit: "m", minimum: 0, open: "minimum", maximum: null, required: true, source: "Measure partition in metres." },
        leafThickness: { unit: "m", minimum: 0, open: "minimum", maximum: null, required: true, source: "Measure leafThickness in metres." },
      },
      fixed: {
        ...params,
        pitch: AutoMovieArchetypeStartingGate.PITCH,
        stalls: params.stalls ?? AutoMovieArchetypeStartingGate.STALLS,
      },
      bands: AutoMovieArchetypeStartingGate.BANDS,
    }, params);
}
