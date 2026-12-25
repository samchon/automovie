import type {
  IAutoMovieIrradianceProbe,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { sphericalBasis } from "./sphericalBasis";

export function irradianceOf(
  probe: Pick<IAutoMovieIrradianceProbe, "coefficients">,
  normal: IAutoMovieVector3,
): [number, number, number] {
  const length: number = hypotBinary64(normal.x, normal.y, normal.z);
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
