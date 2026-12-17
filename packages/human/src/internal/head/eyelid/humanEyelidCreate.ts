import type {
  IAutoMovieHumanEyeSeat,
  IAutoMovieHumanEyelid,
  IAutoMovieHumanLoftAperture,
} from "@automovie/interface";

import { evaluateHumanEyelid } from "./evaluateHumanEyelid";

/**
 * Evaluate the lid of an eye aperture.
 *
 * @param aperture Eye aperture, its margin the lid contact line
 * @param eye Calibrated eye sphere behind it
 * @returns The lid samples and the seated globe
 */
export function humanEyelidCreate(
  aperture: IAutoMovieHumanLoftAperture,
  eye: IAutoMovieHumanEyeSeat,
): IAutoMovieHumanEyelid.ILid {
  const { columns, ...rest } = evaluateHumanEyelid(aperture, eye, false);
  return { ...rest, samples: columns };
}
