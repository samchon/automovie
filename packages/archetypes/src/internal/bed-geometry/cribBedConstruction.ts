import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeBed } from "../../furniture/AutoMovieArchetypeBed";
import { cribCareBedConstruction } from "./cribCareBedConstruction";

import type { BedConstructionCribContact } from "./BedConstructionCribContact";
import { drawBedConstruction } from "./drawBedConstruction";

/**
 * Build a crib with a mattress and graspable top rails.
 */
export function cribBedConstruction(
  params: Omit<AutoMovieArchetypeBed.IParams, "kind">,
  seed?: number,
): AutoMovieArchetype<BedConstructionCribContact, AutoMovieArchetypeBed.Dimension> {
  const { builder, d }: ReturnType<typeof drawBedConstruction<BedConstructionCribContact>> =
    drawBedConstruction<BedConstructionCribContact>("crib", params, seed);
  cribCareBedConstruction(builder, d);
  return builder.build(d.mass!);
}
