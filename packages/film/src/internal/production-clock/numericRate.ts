import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieFilmFrameClock,
  IAutoMovieProductionFrameRate,
} from "@automovie/interface";

import { refuse } from "../diagnostics/refuse";
import { MAXIMUM_AVRATIONAL_TERM } from "./MAXIMUM_AVRATIONAL_TERM";
import { MAXIMUM_VIDEO_RATE_TERM } from "./MAXIMUM_VIDEO_RATE_TERM";
import { boundedRate } from "./boundedRate";

/**
 * Upper guard in frames per second (`2^31 + 2 = MAXIMUM_AVRATIONAL_TERM + 3`):
 * keeps the integer bit width `exponent <= 32` so `61 - exponent >= 29` while
 * refusing rates beyond the signed 32-bit rational term range.
 */
const MAXIMUM_NUMERIC_RATE_FPS: number = Number(MAXIMUM_AVRATIONAL_TERM) + 3;

/** Significand precision in bits of IEEE 754 binary64 (`p = 53`). */
const BINARY64_SIGNIFICAND_BITS: number = 53;

/**
 * Fixed-point binary scaling exponent (`2^61` fractional bits for `fps < 1`,
 * shrinking as `61 - exponent` for `fps >= 1`): keeps the rounded numerator
 * below `2^62` across all rates in `(0, MAXIMUM_NUMERIC_RATE_FPS]` while
 * retaining full 53-bit binary64 precision.
 */
const FIXED_POINT_SCALE_BITS: number = 61;

/**
 * Convert a positive numeric frame rate to a bounded rational fraction using
 * IEEE 754 binary64 fixed-point scaling followed by continued-fraction
 * reduction, returning a clock refusal when the rate is non-positive,
 * non-finite, exceeds the 32-bit encoder range, or reduces to a zero term.
 *
 * @reference [IEEE 754-2019](https://standards.ieee.org/ieee/754/6210/):
 *   binary64 significand-exponent decomposition for exact fixed-point scaling
 * @reference [Khinchin, "Continued Fractions"](https://archive.org/details/continuedfractio00khin):
 *   bounded continued-fraction rational reduction
 */
export function numericRate(
  fps: number,
): ReturnType<IAutoMovieFilmFrameClock["rate"]> {
  const excessive: boolean = fps > MAXIMUM_NUMERIC_RATE_FPS;
  if (fps > 0 && !excessive) {
    const exponent: number = Math.max(
      0,
      AutoMovieGeometryMath.decomposeFiniteBinary64(fps).exponent +
        BINARY64_SIGNIFICAND_BITS,
    );
    const denominator: bigint = 1n << BigInt(FIXED_POINT_SCALE_BITS - exponent);
    const numerator: bigint = BigInt(
      Math.floor(fps * Number(denominator) + 0.5),
    );
    for (const limit of [MAXIMUM_VIDEO_RATE_TERM, MAXIMUM_AVRATIONAL_TERM]) {
      const rate: IAutoMovieProductionFrameRate = boundedRate(
        numerator,
        denominator,
        limit,
      );
      if (rate.numerator && rate.denominator)
        return { success: true, value: rate };
    }
  }
  return refuse(
    "film.clock",
    "clock",
    ["framesPerSecond"],
    fps,
    "A positive rational video rate",
    excessive
      ? "The rate exceeds the supported encoder range."
      : "The rate has no positive rational representation.",
    "Choose a positive finite frame rate in the encoder range.",
  );
}
