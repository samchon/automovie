import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { layCartridgeBox } from "./layCartridgeBox";

import { StageCarrierConstruction } from "../stage-prop-geometry/StageCarrierConstruction";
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
  return StageCarrierConstruction(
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
