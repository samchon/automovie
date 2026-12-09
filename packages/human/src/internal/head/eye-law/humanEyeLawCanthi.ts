import type { AutoMovieVector2Tuple } from "@automovie/interface";

import { HUMAN_EYE_LAW_PUBLISHED_PARAMS } from "./HUMAN_EYE_LAW_PUBLISHED_PARAMS";
import type { IHumanEyeLawInput } from "./IHumanEyeLawInput";
import type { IHumanEyeLawParams } from "./IHumanEyeLawParams";

/**
 * Compute medial and lateral canthus coordinates `[temporalMm, upMm]` in the
 * pupil-centred level frontal eye frame.
 *
 * Basis: `Derived` chord projection from `eye.length` and `eye.tilt` anchored
 * vertically by injectable `params.medialCanthusDropMm` (`Source` default:
 * van den Bosch et al. 1999, 3.7 mm). Horizontal pupil centering is an
 * immature `ESTIMATE` assumption pending direct pupil–canthus biometry.
 */
export function humanEyeLawCanthi(
  eye: IHumanEyeLawInput,
  params: IHumanEyeLawParams = HUMAN_EYE_LAW_PUBLISHED_PARAMS,
): [AutoMovieVector2Tuple, AutoMovieVector2Tuple] {
  if (!(eye.length > 0))
    throw new Error("eye law: fissure length must be positive");
  const tiltRad: number = (eye.tilt * Math.PI) / 180;
  const half: number = (eye.length * Math.cos(tiltRad)) / 2;
  const medialY: number = -params.medialCanthusDropMm;
  return [
    [-half, medialY],
    [half, medialY + eye.length * Math.sin(tiltRad)],
  ];
}
