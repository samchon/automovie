import type { IHumanHairHelix } from "./IHumanHairHelix";

/**
 * Helix that matches a circle and has a number of waves on 5 cm of hair.
 *
 * A turn of a helix of radius r and reduced pitch c takes 2 pi sqrt(r^2 + c^2)
 * of hair, and its curve is that of a circle of diameter 2 (r^2 + c^2) / r.
 *
 * @param diameter Diameter of the circle, metres, at least that of the turns
 *   laid flat.
 * @param waves Waves on 5 cm of hair.
 */
export function coilHumanHair(
  diameter: number,
  waves: number,
): IHumanHairHelix {
  const size: number = 0.05 / (2 * Math.PI * waves);
  const radius: number = 2 * size * size / diameter;
  return {
    radius,
    pitch: 2 * Math.PI * Math.sqrt(size * size - radius * radius),
  };
}
