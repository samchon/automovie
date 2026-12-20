import { RING_APRON } from "./RING_APRON";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeRing } from "../../models/gym/AutoMovieArchetypeRing";
import { RING_BANDS } from "./RING_BANDS";
import { RING_UNITS } from "./RING_UNITS";
import { declareRing } from "./declareRing";

/** Declare a boxing or kickboxing ring. */
export function createRingArchetype(
  params: AutoMovieArchetypeRing.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRing.Affordance,
  AutoMovieArchetypeRing.Dimension
> {
  const { id, location, ...fixed } = params;
  return declareRing({
    family: "ring",
    units: RING_UNITS,
    seed,
    fixed,
    limits: {
      mass: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "kg", source: "Measured mass of the apparatus." },
      postDiameter: { required: true, minimum: 0, maximum: 2 * RING_APRON, open: "minimum", unit: "m", source: "Measured postDiameter of the apparatus." },
    },
    bands: RING_BANDS,
  }, { id, location });
}
