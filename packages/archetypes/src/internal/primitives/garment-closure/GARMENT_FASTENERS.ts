import type { IAutoMovieGarmentSolid } from "@automovie/interface";

import { METAL_MATERIAL } from "./METAL_MATERIAL";
import { PLASTIC_MATERIAL } from "./PLASTIC_MATERIAL";
import { garmentButton } from "./garmentButton";

/**
 * What a garment closes with where its author states nothing else.
 *
 * Button diameters follow the apparel ligne unit (1 L = 1/40 in = 0.635 mm): 18L (~11 mm)
 * for shirt fronts, 32L (~20 mm) for blazer/coat fronts, and 27L (~17 mm) for trouser/jeans
 * tack buttons. Densities follow typical polyester resin (~1300 kg/m³) and zinc/steel
 * hardware (~7000 kg/m³).
 *
 * ESTIMATE: button thicknesses, slider overall box and mass, and surface colours and
 * roughness, for which no single published source was found. They set how large a fastener
 * looks and how much it weighs on the cloth, not how the garment is cut.
 */
export const GARMENT_FASTENERS = {
  /** 18L (~11 mm) shirt button; thickness and finish estimated. */
  shirtButton: garmentButton(
    { radius: 0.0055, offset: 0.00125, thickness: 0.0025, density: 1300 },
    PLASTIC_MATERIAL,
  ),

  /** 32L (~20 mm) coat button; thickness and finish estimated. */
  coatButton: garmentButton(
    { radius: 0.01, offset: 0.002, thickness: 0.004, density: 1300 },
    PLASTIC_MATERIAL,
  ),

  /** 27L (~17 mm) metal trouser tack button; thickness and finish estimated. */
  trouserButton: garmentButton(
    { radius: 0.0085, offset: 0.0015, thickness: 0.003, density: 7000 },
    METAL_MATERIAL,
  ),

  /**
   * Zipper slider with pull tab, 30 mm long along the teeth, on both edges of a zipper.
   * ESTIMATE: overall dimensions (30 x 7 x 3 mm) and mass (4 g).
   */
  slider: {
    shape: { type: "box", width: 0.03, height: 0.007, depth: 0.003 },
    mass: 0.004,
    material: METAL_MATERIAL,
  },
} as const satisfies Readonly<Record<string, IAutoMovieGarmentSolid.IBody>>;
