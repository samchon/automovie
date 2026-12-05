import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeBed } from "../../furniture/AutoMovieArchetypeBed";
import { gurneyCareBedConstruction } from "./gurneyCareBedConstruction";

import type { BedConstructionGurneyContact } from "./BedConstructionGurneyContact";
import { drawBedConstruction } from "./drawBedConstruction";

/**
 * Build a stretcher on casters with a supported patient surface.
 */
export function gurneyBedConstruction(
  params: Omit<AutoMovieArchetypeBed.IParams, "kind">,
  seed?: number,
): AutoMovieArchetype<BedConstructionGurneyContact, AutoMovieArchetypeBed.Dimension> {
  const { builder, d }: ReturnType<typeof drawBedConstruction<BedConstructionGurneyContact>> =
    drawBedConstruction<BedConstructionGurneyContact>("gurney", params, seed);
  gurneyCareBedConstruction(builder, d);
  return builder.build(d.mass!);
}
