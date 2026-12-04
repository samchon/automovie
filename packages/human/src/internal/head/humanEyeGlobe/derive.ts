import type { IAutoMovieHumanEyeGlobe } from "@automovie/interface";

import { dimensions } from "./dimensions";

export function derive(): IAutoMovieHumanEyeGlobe.IDerived {
  const k: number = Math.sqrt(
    1 - (dimensions.limbusRadius / dimensions.radial) ** 2,
  );
  const capOffset: number = Math.sqrt(
    dimensions.cornealRadius ** 2 - dimensions.limbusRadius ** 2,
  );
  const sag: number = dimensions.cornealRadius - capOffset;
  const axial: number = (dimensions.axialLength - sag) / (1 + k);
  const limbus: number = axial * k;
  const apex: number = limbus + sag;
  return {
    axial,
    limbus,
    cornealCentre: limbus - capOffset,
    apex,
    pupil: apex - dimensions.anteriorChamberDepth,
  };
}
