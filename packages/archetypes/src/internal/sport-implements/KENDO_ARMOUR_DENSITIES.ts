import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";

/**
 * How heavy each material of a piece is beside the others, kilograms per cubic
 * metre: aluminium for the grille and leather for the plate from the tables
 * that `MATERIAL_DENSITIES` names, and an estimated figure for quilted cotton,
 * which those tables lack.
 */
export const KENDO_ARMOUR_DENSITIES: Readonly<
  Record<"pad" | "grille" | "plate", number>
> = {
  pad: 300,
  grille: MATERIAL_DENSITIES.aluminium,
  plate: MATERIAL_DENSITIES.leather,
};
