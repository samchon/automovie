import type { IAutoMovieHumanEyeGlobe } from "@automovie/interface";

import { humanEyeGlobeDimensions } from "./humanEyeGlobeDimensions";

/**
 * Evaluate {@link IDerived} from {@link dimensions}.
 *
 * @returns Derived axial positions in millimetres
 */
export function humanEyeGlobeDerive(): IAutoMovieHumanEyeGlobe.IDerived {
  const k: number = Math.sqrt(
    1 - (humanEyeGlobeDimensions.limbusRadius / humanEyeGlobeDimensions.radial) ** 2,
  );
  const capOffset: number = Math.sqrt(
    humanEyeGlobeDimensions.cornealRadius ** 2 - humanEyeGlobeDimensions.limbusRadius ** 2,
  );
  const sag: number = humanEyeGlobeDimensions.cornealRadius - capOffset;
  const axial: number = (humanEyeGlobeDimensions.axialLength - sag) / (1 + k);
  const limbus: number = axial * k;
  const apex: number = limbus + sag;
  return {
    axial,
    limbus,
    cornealCentre: limbus - capOffset,
    apex,
    pupil: apex - humanEyeGlobeDimensions.anteriorChamberDepth,
  };
}
