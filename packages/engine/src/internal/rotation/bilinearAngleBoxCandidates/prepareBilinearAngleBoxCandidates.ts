import type { IAutoMovieAngleRange } from "@automovie/interface";

import type { IPreparedBilinearAngleBoxCandidates } from "./IPreparedBilinearAngleBoxCandidates";
import { pairBilinearAngles } from "./pairBilinearAngles";
import { prepareBilinearBox } from "./prepareBilinearBox";

/**
 * Prepare an unchanged rig-angle box for repeated queries.
 */
export function prepareBilinearAngleBoxCandidates(
  ranges: readonly [IAutoMovieAngleRange, IAutoMovieAngleRange],
): IPreparedBilinearAngleBoxCandidates {
  const admitted: boolean = !ranges.some(
    (range: IAutoMovieAngleRange): boolean => range.min > range.max,
  );
  const enumerate: IPreparedBilinearAngleBoxCandidates["fromScalarsFlat"] = prepareBilinearBox(
    ranges,
  );
  const scalar: IPreparedBilinearAngleBoxCandidates["fromScalarsFlat"] = (
    m00: number,
    m01: number,
    m10: number,
    m11: number,
    referenceX: number,
    referenceY: number,
    into?: number[],
  ): number[] | null => {
    if (!admitted)
      throw new Error("Bilinear angle boxes require ordered inputs.");
    return enumerate(m00, m01, m10, m11, referenceX, referenceY, into);
  };
  return Object.assign(
    (
      matrix: readonly [number, number, number, number],
      reference: readonly [number, number],
    ): [number, number][] | null =>
      pairBilinearAngles(
        scalar(
          matrix[0],
          matrix[1],
          matrix[2],
          matrix[3],
          reference[0],
          reference[1],
        ),
      ),
    {
      fromScalars: (
        m00: number,
        m01: number,
        m10: number,
        m11: number,
        referenceX: number,
        referenceY: number,
      ): [number, number][] | null =>
        pairBilinearAngles(scalar(m00, m01, m10, m11, referenceX, referenceY)),
      fromScalarsFlat: scalar,
    },
  );
}
