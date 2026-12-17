import type { IQuadrupedBarrelSection } from "./IQuadrupedBarrelSection";
import { QUADRUPED_BARREL_GAUSS } from "./QUADRUPED_BARREL_GAUSS";
import { QUADRUPED_BARREL_PANELS } from "./QUADRUPED_BARREL_PANELS";

/**
 * The surface's length round the section from the second semi-axis's end (the
 * dorsal line, for a barrel) to a parametric angle down a flank.
 *
 * The point `(a sin t, b cos t)` moves at `√(a² cos² t + b² sin² t)`; its
 * integral has no closed form, so eight panels of five-point Gauss-Legendre
 * quadrature take it, exact for any polynomial of degree nine on a panel.
 *
 * @param section The section.
 * @param angle The parametric angle from the dorsal line, radians.
 * @returns Metres along the surface.
 */
export function arcQuadrupedBarrel(
  section: IQuadrupedBarrelSection,
  angle: number,
): number {
  const a: number = section.halfWidth;
  const b: number = section.halfDepth;
  const width: number = angle / QUADRUPED_BARREL_PANELS;
  let total: number = 0;
  for (let k: number = 0; k < QUADRUPED_BARREL_PANELS; k++) {
    const middle: number = (k + 0.5) * width;
    for (const [node, weight] of QUADRUPED_BARREL_GAUSS) {
      const t: number = middle + (node * width) / 2;
      total +=
        (weight * width * Math.hypot(a * Math.cos(t), b * Math.sin(t))) / 2;
    }
  }
  return total;
}
