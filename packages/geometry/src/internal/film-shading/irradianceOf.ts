import type {
  IAutoMovieIrradianceProbe,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareIrradianceRead } from "./prepareIrradianceRead";

/**
 * Evaluate band-2 (9-coefficient) real spherical harmonic RGB irradiance along
 * `normal`. Returns `[0, 0, 0]` when `normal` is zero or non-finite.
 *
 * @reference Ramamoorthi & Hanrahan (2001), "An Efficient Representation for
 *   Irradiance Environment Maps", SIGGRAPH 2001, §3.
 */
export function irradianceOf(
  probe: Pick<IAutoMovieIrradianceProbe, "coefficients">,
  normal: IAutoMovieVector3,
): [number, number, number] {
  return prepareIrradianceRead(normal)?.(probe) ?? [0, 0, 0];
}
