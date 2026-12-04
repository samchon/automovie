import type { IAutoMovieHumanEyeGlobe } from "@automovie/interface";

import { dimensions } from "./dimensions";
import { derive } from "./derive";

export function anterior(rho: number): number | null {
  const g: IAutoMovieHumanEyeGlobe.IDerived = derive();
  if (rho <= dimensions.limbusRadius)
    return (
      g.cornealCentre + Math.sqrt(dimensions.cornealRadius ** 2 - rho ** 2)
    );
  if (rho >= dimensions.radial) return null;
  return g.axial * Math.sqrt(1 - (rho / dimensions.radial) ** 2);
}
