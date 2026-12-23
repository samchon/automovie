import type { IAutoMovieHumanEyeGlobe } from "@automovie/interface";

/**
 * Places of an eyeball's surfaces along the gaze.
 *
 * @returns Derived axial positions in millimetres
 */
export function humanEyeGlobeDerive(globe: IAutoMovieHumanEyeGlobe.IDimensions): IAutoMovieHumanEyeGlobe.IDerived {
  const k: number = Math.sqrt(
    1 - (globe.limbusRadius / globe.radial) ** 2,
  );
  const capOffset: number = Math.sqrt(
    globe.cornealRadius ** 2 - globe.limbusRadius ** 2,
  );
  const sag: number = globe.cornealRadius - capOffset;
  const axial: number = (globe.axialLength - sag) / (1 + k);
  const limbus: number = axial * k;
  const apex: number = limbus + sag;
  return {
    axial,
    limbus,
    cornealCentre: limbus - capOffset,
    apex,
  };
}
