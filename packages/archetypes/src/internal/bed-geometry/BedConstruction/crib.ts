import type { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeBed } from "../../../furniture/AutoMovieArchetypeBed";
import * as CareBedConstruction from "../CareBedConstruction";

import type { CribContact } from "./CribContact";
import { draw } from "./draw";

/**
 * Build a crib with a mattress and graspable top rails.
 */
export function crib(
  params: Omit<AutoMovieArchetypeBed.IParams, "kind">,
  seed?: number,
): AutoMovieArchetype<CribContact, AutoMovieArchetypeBed.Dimension> {
  const { builder, d }: ReturnType<typeof draw<CribContact>> =
    draw<CribContact>("crib", params, seed);
  CareBedConstruction.crib(builder, d);
  return builder.build(d.mass!);
}
