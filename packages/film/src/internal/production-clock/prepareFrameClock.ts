import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";
import type { IAutoMovieProductionFrameRate } from "@automovie/interface";

import type { IPreparedFrameClock } from "./IPreparedFrameClock";
import { admitProductionFrameRate } from "./admitProductionFrameRate";
import { scaleClockRatio } from "./scaleClockRatio";

// OpenTimelineIO 363d71e8a986 src/opentime/rationalTime.h:63–76 and
// tests/test_opentime.py:108–121. GStreamer 46ac40e2df22
// subprojects/gst-plugins-base/gst-libs/gst/video/video-info.c:1580–1603
// scales each boundary from its index, never from the previous rounded time.
/**
 * @reference [OpenTimelineIO](https://github.com/AcademySoftwareFoundation/OpenTimelineIO):
 * the times of a rational rate
 * @reference [GStreamer](https://github.com/GStreamer/gstreamer): each boundary scaled
 * from its index, its principle alone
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
