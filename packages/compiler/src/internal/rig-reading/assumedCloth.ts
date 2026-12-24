import { AutoMovieGeometryGravity } from "@automovie/geometry";
import type { AutoMoviePhysicsGarmentSheet } from "@automovie/physics";

/**
 * A plain woven cloth of a stated weight, for a garment that states nothing else of its cloth.
 *
 * It is not stretched and not sheared, and it bends by Peirce's law `B = ? g c³`, in which `c` is
 * the length at which a strip bends under its own weight. So a heavy cloth is stiff and
 * thick, and a light one limp and thin.
 *
 * @param density Kilograms per square metre.
 * @reference Peirce, "The 'handle' of cloth as a measurable quantity", Journal of the Textile
 *   Institute 21, 1930, T377: flexural rigidity as weight by area and the cube of the bending length.
 */
export function assumedCloth(density: number): AutoMoviePhysicsGarmentSheet.ICloth {
  return {
    id: "cloth",
    thickness: density / BULK,
    warp: null,
    weft: null,
    shear: null,
    bending: density * AutoMovieGeometryGravity.STANDARD * BENDING_LENGTH * BENDING_LENGTH * BENDING_LENGTH,
  };
}

/** Kilograms per cubic metre of cloth with the air in it. ASSUMED: a shirt cloth of 0.15 kg/m² is some 0.35 mm thick. */
const BULK: number = 430;

/** Metres. ASSUMED: soft woven cloths lie between 1 and 3 cm. */
const BENDING_LENGTH: number = 0.02;
