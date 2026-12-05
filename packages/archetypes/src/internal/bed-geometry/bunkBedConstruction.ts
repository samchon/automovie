import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeBed } from "../../furniture/AutoMovieArchetypeBed";
import { bunkCareBedConstruction } from "./bunkCareBedConstruction";

import type { BedConstructionBunkContact } from "./BedConstructionBunkContact";
import { drawBedConstruction } from "./drawBedConstruction";

/**
 * Build a bunk bed with two sleep surfaces and a graspable guard rail.
 */
export function bunkBedConstruction(
  params: Omit<AutoMovieArchetypeBed.IParams, "kind">,
  seed?: number,
): AutoMovieArchetype<BedConstructionBunkContact, AutoMovieArchetypeBed.Dimension> {
  const { builder, d }: ReturnType<typeof drawBedConstruction<BedConstructionBunkContact>> =
    drawBedConstruction<BedConstructionBunkContact>("bunk", params, seed);
  bunkCareBedConstruction(builder, d);
  return builder.build(d.mass!, { rests: "wood" });
}
