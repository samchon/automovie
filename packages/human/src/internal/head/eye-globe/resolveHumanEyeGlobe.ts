import type { IAutoMovieHumanEyeGlobeMeasures } from "@automovie/interface";

import type { IHumanEyeGlobe } from "../../skin-appearance/IHumanEyeGlobe";
import { HUMAN_EYE_GLOBE_MEAN } from "./HUMAN_EYE_GLOBE_MEAN";
import { humanEyeGlobeDerive } from "./humanEyeGlobeDerive";

/**
 * Complete the measures of an eyeball by the published means of adults, each in the
 * size of this one. So the iris and the cornea of a child fit its eyeball.
 *
 * @throws {RangeError} When the iris is as wide as the cornea's sphere or the
 *   eyeball, the pupil as wide as the iris, or the dome consumes the axial length.
 */
export function resolveHumanEyeGlobe(
  { diameter, irisDiameter, pupilDiameter, axialLength, cornealRadius }: IAutoMovieHumanEyeGlobeMeasures = {},
): IHumanEyeGlobe.IDimensions {
  const size: number = diameter !== undefined
    ? diameter / 2 / HUMAN_EYE_GLOBE_MEAN.radial
    : axialLength !== undefined
      ? axialLength / HUMAN_EYE_GLOBE_MEAN.axialLength
      : 1;
  const half = (whole: number | undefined, mean: number): number => (whole === undefined
    ? size * mean
    : whole / 2);
  const globe: IHumanEyeGlobe.IDimensions = {
    radial: half(diameter, HUMAN_EYE_GLOBE_MEAN.radial),
    axialLength: axialLength ?? size * HUMAN_EYE_GLOBE_MEAN.axialLength,
    cornealRadius: cornealRadius ?? size * HUMAN_EYE_GLOBE_MEAN.cornealRadius,
    limbusRadius: half(irisDiameter, HUMAN_EYE_GLOBE_MEAN.limbusRadius),
    pupilRadius: half(pupilDiameter, HUMAN_EYE_GLOBE_MEAN.pupilRadius),
  };
  if (!(globe.pupilRadius > 0 && globe.pupilRadius < globe.limbusRadius &&
    globe.limbusRadius < Math.min(globe.cornealRadius, globe.radial)))
    throw new RangeError("The pupil, the iris and the cornea of an eye do not fit into each other.");
  humanEyeGlobeDerive(globe);
  return globe;
}
