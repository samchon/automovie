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
 * Convert a positive numeric frame rate to a bounded rational fraction using
 * fixed-point scaling followed by continued-fraction reduction.
 */
export function numericRate(
  fps: number,
): ReturnType<IAutoMovieFilmFrameClock["rate"]> {
  const excessive: boolean = fps > Number(MAXIMUM_AVRATIONAL_TERM) + 3;
  if (fps > 0 && !excessive) {
    const exponent: number = Math.max(
      0,
      AutoMovieGeometryMath.decomposeFiniteBinary64(fps).exponent + 53,
    );
    const denominator: bigint = 1n << BigInt(61 - exponent);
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
