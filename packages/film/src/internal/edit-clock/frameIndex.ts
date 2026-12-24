import type { IAutoMovieProductionFrameRate } from "@automovie/interface";

import { scaleClockRatio } from "../production-clock/scaleClockRatio";
import type { IRatio } from "./IRatio";

export function frameIndex(time: IRatio, rate: IAutoMovieProductionFrameRate,
  rounding: "floor" | "ceiling" | "nearest"): number | null {
  return time.n < 0n
    ? null
    : scaleClockRatio(
        time.n * BigInt(rate.numerator),
        time.d * BigInt(rate.denominator),
        rounding,
      );
}
