import type { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeBed } from "../../../furniture/AutoMovieArchetypeBed";
import * as CareBedConstruction from "../CareBedConstruction";

import type { GurneyContact } from "./GurneyContact";
import { draw } from "./draw";

/**
 * Build a stretcher on casters with a supported patient surface.
 */
export function gurney(
  params: Omit<AutoMovieArchetypeBed.IParams, "kind">,
  seed?: number,
): AutoMovieArchetype<GurneyContact, AutoMovieArchetypeBed.Dimension> {
  const { builder, d }: ReturnType<typeof draw<GurneyContact>> =
    draw<GurneyContact>("gurney", params, seed);
  CareBedConstruction.gurney(builder, d);
  return builder.build(d.mass!);
}
