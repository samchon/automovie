import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeStillRings } from "../../models/gym/AutoMovieArchetypeStillRings";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { statedOrPublished } from "../authored-measures/statedOrPublished";
import { withReference } from "../authored-measures/withReference";
import { STILL_RINGS_BANDS } from "./STILL_RINGS_BANDS";
import { STILL_RINGS_REFERENCE } from "./STILL_RINGS_REFERENCE";
import { STILL_RINGS_UNITS } from "./STILL_RINGS_UNITS";
import { declareStillRings } from "./declareStillRings";

/** A ring's travel to one side: its cable only pulls. */
const TRAVEL = {
  ...authoredLimit<AutoMovieArchetypeStillRings.Dimension>("degrees", "A hanging ring stays below the beam."),
  maximum: 90,
};

/** Declare a competition still-rings frame. */
export function createStillRingsArchetype(
  params: AutoMovieArchetypeStillRings.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStillRings.Affordance,
  AutoMovieArchetypeStillRings.Dimension
> {
  const { id, location, webbing, ...fixed } = params;
  const { bands, limits } = statedOrPublished<AutoMovieArchetypeStillRings.Dimension>(
    STILL_RINGS_BANDS,
    STILL_RINGS_UNITS,
    fixed,
  );
  return declareStillRings(withReference<AutoMovieArchetypeStillRings.Dimension>({
    family: "stillRings",
    units: STILL_RINGS_UNITS,
    seed,
    fixed,
    bands,
    limits: {
      ...limits,
      ...authoredLimits<AutoMovieArchetypeStillRings.Dimension>(STILL_RINGS_UNITS, {
        mass: "Installed apparatus mass.",
        ringMass: "One wooden ring.",
        strapMass: "One strap.",
        cableMass: "One suspension cable.",
      }),
      swing: TRAVEL,
      sway: TRAVEL,
    },
  }, STILL_RINGS_REFERENCE), { id, location, webbing });
}
