import type { IAutoMovieGarmentSolid } from "@automovie/interface";

import { garmentBuckle } from "./garmentBuckle";
import { garmentButton } from "./garmentButton";

const PLASTIC: IAutoMovieGarmentSolid.Material = {
  id: "button",
  name: "plastic",
  baseColor: { r: 0.6, g: 0.58, b: 0.52, a: 1, hex: null },
  metallic: 0,
  roughness: 0.35,
  emissive: null,
  opacity: 1,
  baseColorTexture: null,
};

const METAL: IAutoMovieGarmentSolid.Material = {
  id: "metal",
  name: "metal",
  baseColor: { r: 0.55, g: 0.53, b: 0.5, a: 1, hex: null },
  metallic: 1,
  roughness: 0.4,
  emissive: null,
  opacity: 1,
  baseColorTexture: null,
};

/**
 * What a garment closes with where its author states nothing else.
 *
 * Button diameters follow the apparel ligne unit (1 L = 1/40 in = 0.635 mm): 18L (~11 mm)
 * for shirt fronts, 32L (~20 mm) for blazer/coat fronts, and 27L (~17 mm) for trouser/jeans
 * tack buttons. Densities follow typical polyester resin (~1300 kg/m³) and zinc/steel
 * hardware (~7000 kg/m³).
 *
 * ESTIMATE: button thicknesses, slider overall box and mass, buckle bar/depth/opening length,
 * and surface colours and roughness, for which no single published source was found. They set
 * how large a fastener looks and how much it weighs on the cloth, not how the garment is cut.
 */
export const GARMENT_FASTENERS = {
  /** 18L (~11 mm) shirt button; thickness and finish estimated. */
  shirtButton: garmentButton({ width: 0.011, thickness: 0.0025, density: 1300 }, PLASTIC),

  /** 32L (~20 mm) coat button; thickness and finish estimated. */
  coatButton: garmentButton({ width: 0.02, thickness: 0.004, density: 1300 }, PLASTIC),

  /** 27L (~17 mm) metal trouser tack button; thickness and finish estimated. */
  trouserButton: garmentButton({ width: 0.017, thickness: 0.003, density: 7000 }, METAL),

  /**
   * Zipper slider with pull tab, 30 mm long along the teeth, on both edges of a zipper.
   * ESTIMATE: overall dimensions (30 x 7 x 3 mm) and mass (4 g).
   */
  slider: {
    shape: { type: "box", width: 0.03, height: 0.007, depth: 0.003 },
    mass: 0.004,
    material: METAL,
  },
} as const satisfies Readonly<Record<string, IAutoMovieGarmentSolid.IBody>>;

/**
 * A metal buckle frame sized to a belt's width.
 *
 * ESTIMATE: frame bar width, opening length, depth and surface finish.
 */
export function defaultBeltBuckle(beltWidth: number): IAutoMovieGarmentSolid.IBody {
  return garmentBuckle(beltWidth, 7000, METAL);
}
