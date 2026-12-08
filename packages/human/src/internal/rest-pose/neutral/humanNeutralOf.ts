import type {
  IAutoMovieHumanBodyCalibration,
  IAutoMovieHumanNeutral,
} from "@automovie/interface";

import { humanNeutralDerive } from "./humanNeutralDerive";

/**
 * Derive the supplied body's neutral from this request's original inputs.
 *
 * @param _calibration The body, retained in the call signature for compatibility.
 * @param source The body's rings and bind skeleton, read once in this call.
 * @returns The neutral derived from the supplied source.
 */
export function humanNeutralOf(
  _calibration: IAutoMovieHumanBodyCalibration,
  source: IAutoMovieHumanNeutral.OfSource,
): IAutoMovieHumanNeutral.IOutput {
  const { rings, joints }: IAutoMovieHumanNeutral.ISource = source();
  return humanNeutralDerive(rings, joints);
}
