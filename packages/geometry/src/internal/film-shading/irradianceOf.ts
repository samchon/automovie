import type {
  IAutoMovieIrradianceProbe,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { sphericalBasis } from "./sphericalBasis";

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
  const length: number = hypotBinary64(normal.x, normal.y, normal.z);
  // An overflowing norm cannot normalize the surface direction.
  if (length === 0 || length === Infinity) return [0, 0, 0];
  const basis: number[] = sphericalBasis(
    normal.x / length,
    normal.y / length,
    normal.z / length,
  );
  const result: [number, number, number] = [0, 0, 0];
  for (let k: number = 0; k < 9; ++k)
    for (let c: number = 0; c < 3; ++c)
      result[c] += probe.coefficients[3 * k + c]! * basis[k]!;
  return result;
}
