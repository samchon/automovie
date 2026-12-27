import type { IHumanEyeGlobe } from "../../skin-appearance/IHumanEyeGlobe";

/**
 * Places of an eyeball's surfaces along the gaze.
 *
 * @returns Derived axial positions in millimetres
 * @throws {RangeError} When the dome leaves no room for the sclera.
 */
export function humanEyeGlobeDerive(
  globe: IHumanEyeGlobe.IDimensions,
): IHumanEyeGlobe.IDerived {
  const share: number = globe.limbusRadius / globe.radial;
  const k: number = Math.sqrt(1 - share * share);
  const capOffset: number = Math.sqrt(
    globe.cornealRadius * globe.cornealRadius - globe.limbusRadius * globe.limbusRadius,
  );
  const sag: number = globe.cornealRadius - capOffset;
  const axial: number = (globe.axialLength - sag) / (1 + k);
  const limbus: number = axial * k;
  const apex: number = limbus + sag;
  if (!(axial > 0 && limbus > 0 && apex > limbus))
    throw new RangeError("The axial length must span the corneal dome and a positive scleral axis.");
  return {
    axial,
    limbus,
    cornealCentre: limbus - capOffset,
    apex,
  };
}
