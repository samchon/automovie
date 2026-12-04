import type { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeBed } from "../../../furniture/AutoMovieArchetypeBed";
import * as CareBedConstruction from "../CareBedConstruction";

import type { BunkContact } from "./BunkContact";
import { draw } from "./draw";

/**
 * Build a bunk bed with two sleep surfaces and a graspable guard rail.
 */
export function bunk(
  params: Omit<AutoMovieArchetypeBed.IParams, "kind">,
  seed?: number,
): AutoMovieArchetype<BunkContact, AutoMovieArchetypeBed.Dimension> {
  const { builder, d }: ReturnType<typeof draw<BunkContact>> =
    draw<BunkContact>("bunk", params, seed);
  CareBedConstruction.bunk(builder, d);
  return builder.build(d.mass!, { rests: "wood" });
}
