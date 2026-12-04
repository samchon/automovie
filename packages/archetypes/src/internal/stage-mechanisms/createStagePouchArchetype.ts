import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { lay } from "./CartridgeBox";

import {
  StageCarrierConstruction,
  facingWearer,
} from "../stage-prop-geometry/StageCarrierConstruction";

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
      lay(
        builder,
        d,
        slots,
        facingWearer,
      );
    },
  );
}
