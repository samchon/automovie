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
 * ESTIMATE: every size, density and finish here, for which no source was found. They set how
 * large the button, slider or buckle looks and how much it pulls at the cloth, not how the
 * garment is cut.
 */
export const GARMENT_FASTENERS = {
  /** 11 mm wide (estimated). */
  shirtButton: garmentButton({ width: 0.011, thickness: 0.0025, density: 1300 }, PLASTIC),

  /** 20 mm wide (estimated). */
  coatButton: garmentButton({ width: 0.02, thickness: 0.004, density: 1300 }, PLASTIC),

  /** 17 mm wide, of metal (estimated). */
  trouserButton: garmentButton({ width: 0.017, thickness: 0.003, density: 7000 }, METAL),

  /** The slider with its pull, 30 mm long along the teeth, on both edges of a zipper (estimated). */
  slider: {
    shape: { type: "box", width: 0.03, height: 0.007, depth: 0.003 },
    mass: 0.004,
    material: METAL,
  },
} as const satisfies Readonly<Record<string, IAutoMovieGarmentSolid.IBody>>;

/**
 * A metal buckle frame sized to a belt's width (estimated).
 *
 * ESTIMATE: frame proportions and metal density (7000 kg/m³), for which no source was found.
 */
export function defaultBeltBuckle(beltWidth: number): IAutoMovieGarmentSolid.IBody {
  return garmentBuckle(beltWidth, 7000, METAL);
}
