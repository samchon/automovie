import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeVessel } from "../../props/AutoMovieArchetypeVessel";
import type { VesselConstructionAshtrayContact } from "./VesselConstructionAshtrayContact";
import { dishGripVesselConstruction } from "./dishGripVesselConstruction";
import { drawVesselConstruction } from "./drawVesselConstruction";

/**
 * Build an ashtray grasped from below.
 */
export function ashtrayVesselConstruction(
  params: Omit<AutoMovieArchetypeVessel.IParams, "kind">,
  seed?: number,
): AutoMovieArchetype<VesselConstructionAshtrayContact, AutoMovieArchetypeVessel.Dimension> {
  const { builder, d }: ReturnType<typeof drawVesselConstruction<VesselConstructionAshtrayContact>> =
    drawVesselConstruction<VesselConstructionAshtrayContact>(
      "ashtray",
      params,
      seed,
    );
  dishGripVesselConstruction(builder, "precision");
  return builder.build(d.mass);
}
