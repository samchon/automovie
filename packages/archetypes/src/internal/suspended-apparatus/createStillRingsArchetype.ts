import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeStillRings } from "../../models/gym/AutoMovieArchetypeStillRings";
import { STILL_RINGS_BANDS } from "./STILL_RINGS_BANDS";
import { STILL_RINGS_UNITS } from "./STILL_RINGS_UNITS";
import { declareStillRings } from "./declareStillRings";

/** Declare a competition still-rings frame. */
export function createStillRingsArchetype(
  params: AutoMovieArchetypeStillRings.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStillRings.Affordance,
  AutoMovieArchetypeStillRings.Dimension
> {
  const { id, location, ...fixed } = params;
  return declareStillRings({
    family: "stillRings",
    units: STILL_RINGS_UNITS,
    seed,
    fixed,
    bands: STILL_RINGS_BANDS,
    limits: {
      mass: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "kg", source: "Installed apparatus mass." },
      ringMass: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "kg", source: "One wooden ring." },
      strapMass: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "kg", source: "One strap." },
      cableMass: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "kg", source: "One suspension cable." },
    },
  }, { id, location });
}
