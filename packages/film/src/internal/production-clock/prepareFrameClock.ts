import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";
import type { IAutoMovieProductionFrameRate } from "@automovie/interface";

import type { IPreparedFrameClock } from "./IPreparedFrameClock";
import { admitProductionFrameRate } from "./admitProductionFrameRate";
import { scaleClockRatio } from "./scaleClockRatio";

/**
 * Prepare a rational frame clock that scales each frame boundary directly from
 * its index rather than accumulating rounded timestamps.
 *
 * @reference [OpenTimelineIO](https://github.com/AcademySoftwareFoundation/OpenTimelineIO):
 * the times of a rational rate
 */
export function prepareFrameClock(
  input: IAutoMovieProductionFrameRate,
): IPreparedFrameClock | null {
  const admitted: ReturnType<typeof admitProductionFrameRate> =
    admitProductionFrameRate(input, "$input.rate");
  if (!admitted.success) return null;
  const { numerator, denominator } = admitted.value;
  const n: bigint = BigInt(numerator);
  const d: bigint = BigInt(denominator);
  return {
    rate: admitted.value,
    seconds(frame: number): number | null {
      if (!Number.isSafeInteger(frame) || frame < 0) return null;
      const product: number = frame * denominator;
      if (Number.isSafeInteger(product)) return product / numerator;
      return AutoMovieGeometryBinary64Operations.roundDyadicQuotient(
        { significand: BigInt(frame) * d, exponent: 0 },
        { significand: n, exponent: 0 },
      );
    },
    frames(
      seconds: number,
      rounding: "floor" | "ceiling" | "nearest",
    ): number | null {
      if (seconds < 0) return null;
      // Keep the exact binary input through the final choice of integer.
      const units: bigint[] = AutoMovieGeometryBinary64Operations.finiteBinary64Grid(
        [seconds, 1],
      );
      return scaleClockRatio(units[0]! * n, units[1]! * d, rounding);
    },
    ticksPerFrame(secondsPerTick: readonly [number, number]): number | null {
      const [top, bottom] = secondsPerTick;
      if (
        !Number.isSafeInteger(top) || top <= 0 ||
        !Number.isSafeInteger(bottom) || bottom <= 0
      ) return null;
      return scaleClockRatio(d * BigInt(bottom), n * BigInt(top), "exact");
    },
  };
}
