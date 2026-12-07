import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeVessel } from "../../props/AutoMovieArchetypeVessel";

import type { VesselConstructionBowlContact } from "./VesselConstructionBowlContact";
import { drawVesselConstruction } from "./drawVesselConstruction";
import { dishGripVesselConstruction } from "./dishGripVesselConstruction";

/**
 * Build a bowl held from beneath with two hands.
 */
export function bowlVesselConstruction(
  params: Omit<AutoMovieArchetypeVessel.IParams, "kind">,
  seed?: number,
): AutoMovieArchetype<VesselConstructionBowlContact, AutoMovieArchetypeVessel.Dimension> {
  const { builder, d }: ReturnType<typeof drawVesselConstruction<VesselConstructionBowlContact>> =
    drawVesselConstruction<VesselConstructionBowlContact>("bowl", params, seed);
  dishGripVesselConstruction(builder, "two-hand");
  return builder.build(d.mass);
}
