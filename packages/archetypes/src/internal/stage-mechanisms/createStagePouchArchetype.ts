import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { layCartridgeBox } from "./layCartridgeBox";

import { buildStageCarrierConstruction } from "../stage-prop-geometry/buildStageCarrierConstruction";
import { facingWearerStageCarrierConstruction } from "../stage-prop-geometry/facingWearerStageCarrierConstruction";

import { AutoMovieArchetypeStagePouch } from "../../weapons/AutoMovieArchetypeStagePouch";

/** Worn stage pouch. */
export function createStagePouchArchetype(
  params: AutoMovieArchetypeStagePouch.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeStagePouch.Affordance,
  AutoMovieArchetypeStagePouch.Dimension
> {
  return buildStageCarrierConstruction(
    "pouch",
    params,
    seed,
    (builder, d, slots) => {
      layCartridgeBox(
        builder,
        d,
        slots,
        facingWearerStageCarrierConstruction,
      );
    },
  );
}
