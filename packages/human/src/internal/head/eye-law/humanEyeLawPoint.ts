import type { AutoMovieVector2Tuple } from "@automovie/interface";

import { HUMAN_EYE_LAW_PUBLISHED_PARAMS } from "./HUMAN_EYE_LAW_PUBLISHED_PARAMS";
import type { IHumanEyeLawInput } from "./IHumanEyeLawInput";
import type { IHumanEyeLawParams } from "./IHumanEyeLawParams";
import { humanEyeLawMargin } from "./humanEyeLawMargin";

/**
 * Evaluate a palpebral margin point `[temporalMm, upMm]` in the level frontal
 * eye frame at polar bearing `degrees` (0 nasal, 90 up, 180 temporal, 270 down).
 *
 * Basis: `Derived` polar-to-Cartesian map of {@link humanEyeLawMargin}.
 */
export function humanEyeLawPoint(
  eye: IHumanEyeLawInput,
  degrees: number,
  blink: number = 0,
  params: IHumanEyeLawParams = HUMAN_EYE_LAW_PUBLISHED_PARAMS,
): AutoMovieVector2Tuple {
  const radius: number = humanEyeLawMargin(eye, degrees, blink, params);
  const rad: number = (degrees * Math.PI) / 180;
  return [-radius * Math.cos(rad), radius * Math.sin(rad)];
}
