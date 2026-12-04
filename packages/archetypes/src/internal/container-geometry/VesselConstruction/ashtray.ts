import type { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeVessel } from "../../../props/AutoMovieArchetypeVessel";

import type { AshtrayContact } from "./AshtrayContact";
import { draw } from "./draw";
import { dishGrip } from "./dishGrip";

/**
 * Build an ashtray grasped from below.
 */
export function ashtray(
  params: Omit<AutoMovieArchetypeVessel.IParams, "kind">,
  seed?: number,
): AutoMovieArchetype<AshtrayContact, AutoMovieArchetypeVessel.Dimension> {
  const { builder, d }: ReturnType<typeof draw<AshtrayContact>> =
    draw<AshtrayContact>("ashtray", params, seed);
  dishGrip(builder, "precision");
  return builder.build(d.mass);
}
