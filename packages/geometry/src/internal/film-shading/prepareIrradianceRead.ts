import type { IAutoMovieIrradianceProbe, IAutoMovieVector3 } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { extremeScale } from "../vectors/vector3/extremeScale";
import { accumulateIrradiance } from "./accumulateIrradiance";
import { sphericalBasis } from "./sphericalBasis";

/** All probes contributing to one receiver share its normalized direction and basis. */
export function prepareIrradianceRead(
  normal: IAutoMovieVector3,
): ((
  probe: Pick<IAutoMovieIrradianceProbe, "coefficients">,
  result?: [number, number, number],
) => [number, number, number]) | null {
  const { x, y, z } = normal;
  const scale: number = extremeScale(Math.max(Math.abs(x), Math.abs(y), Math.abs(z)));
  if (scale === Infinity) return null;
  // Shift small directions into the normal-square range. For a large
  // direction, halving alone fits the norm and keeps small ratios intact.
  const factor: number = scale === 0 ? 1 : scale < 1 ? powerOfTwo(1022) : 0.5;
  const a: number = x * factor, b: number = y * factor, c: number = z * factor;
  const length: number = scale > 1
    ? hypotBinary64(a, b, c)
    : Math.sqrt(a * a + b * b + c * c);
  if (length > 0) {
    const nx: number = a / length, ny: number = b / length, nz: number = c / length;
    if ((x !== 0 && nx === 0) || (y !== 0 && ny === 0) || (z !== 0 && nz === 0))
      throw new RangeError("irradiance direction ratio underflows binary64");
    const basis: number[] = sphericalBasis(nx, ny, nz);
    return ({ coefficients }, result = [0, 0, 0]) => {
      result[2] = 0;
      result[1] = 0;
      result[0] = 0;
      let exact: ReturnType<typeof accumulateIrradiance> = undefined;
      for (let k: number = 0; k < 9; ++k) {
        exact = accumulateIrradiance(
          result,
          exact,
          basis[k]!,
          coefficients[3 * k]!,
          coefficients[3 * k + 1]!,
          coefficients[3 * k + 2]!,
          k === 8,
        );
      }
      return result;
    };
  }
  return null;
}
