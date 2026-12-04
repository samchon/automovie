import type { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeVessel } from "../../../props/AutoMovieArchetypeVessel";

import type { BowlContact } from "./BowlContact";
import { draw } from "./draw";
import { dishGrip } from "./dishGrip";

/**
 * Build a bowl held from beneath with two hands.
 */
export function bowl(
  params: Omit<AutoMovieArchetypeVessel.IParams, "kind">,
  seed?: number,
): AutoMovieArchetype<BowlContact, AutoMovieArchetypeVessel.Dimension> {
  const { builder, d }: ReturnType<typeof draw<BowlContact>> =
    draw<BowlContact>("bowl", params, seed);
  dishGrip(builder, "two-hand");
  return builder.build(d.mass);
}
