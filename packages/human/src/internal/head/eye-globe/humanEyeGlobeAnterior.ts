import type { IAutoMovieHumanEyeGlobe } from "@automovie/interface";

import { humanEyeGlobeDerive } from "./humanEyeGlobeDerive";
import { humanEyeGlobeDimensions } from "./humanEyeGlobeDimensions";

/**
 * Axial position of the globe's anterior surface at a distance from its
 * gaze axis: the cornea inside the limbus, the scleral ellipsoid outside.
 *
 * @param rho Distance from the gaze axis, millimetres
 * @param g Prepared axial dimensions shared by a group of radial reads
 * @returns Millimetres along the gaze from the globe centre; null at or
 *   beyond the globe's radial semi-axis, where no anterior surface stands
 */
export function humanEyeGlobeAnterior(
  rho: number,
  g: IAutoMovieHumanEyeGlobe.IDerived = humanEyeGlobeDerive(),
): number | null {
  if (rho <= humanEyeGlobeDimensions.limbusRadius)
    return (
      g.cornealCentre +
        Math.sqrt(humanEyeGlobeDimensions.cornealRadius ** 2 - rho ** 2)
    );
  if (rho >= humanEyeGlobeDimensions.radial) return null;
  return g.axial * Math.sqrt(1 - (rho / humanEyeGlobeDimensions.radial) ** 2);
}
