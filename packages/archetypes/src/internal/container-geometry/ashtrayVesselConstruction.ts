import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { requireStockArchetype } from "../seeded-parameters/requireStockArchetype";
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
): AutoMovieArchetype.IConstruction<VesselConstructionAshtrayContact, AutoMovieArchetypeVessel.Dimension> {
  const admitted = drawVesselConstruction<VesselConstructionAshtrayContact>(
    "ashtray",
    params,
    seed,
  );
  if (!admitted.success) return { ...admitted, value: null };
  const { builder, d } = requireStockArchetype(admitted);
  dishGripVesselConstruction(builder, "precision");
  return { success: true, value: builder.build(d.mass) };
}
