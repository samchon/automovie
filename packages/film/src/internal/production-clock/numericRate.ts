import type {
  IAutoMovieFilmFrameClock,
  IAutoMovieProductionFrameRate,
} from "@automovie/interface";

import { refuse } from "../diagnostics/refuse";
import { MAXIMUM_AVRATIONAL_TERM } from "./MAXIMUM_AVRATIONAL_TERM";
import { MAXIMUM_VIDEO_RATE_TERM } from "./MAXIMUM_VIDEO_RATE_TERM";
import { boundedRate } from "./boundedRate";

// FFmpeg libavutil/parseutils.c av_parse_video_rate and rational.c av_d2q.
// Keep the encoder's fixed-point conversion before bounded reduction.
/**
 * @reference [FFmpeg](https://github.com/FFmpeg/FFmpeg): how a rate becomes a bounded
 * fraction, its principle alone
 */
export function numericRate(
  fps: number,
): ReturnType<IAutoMovieFilmFrameClock["rate"]> {
  const excessive: boolean = fps > Number(MAXIMUM_AVRATIONAL_TERM) + 3;
  if (fps > 0 && !excessive) {
    const exponent: number = Math.max(0, Math.floor(Math.log2(fps)) + 1);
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
    "A positive FFmpeg video rate",
    excessive
      ? "The rate exceeds FFmpeg's range."
      : "The rate has no positive FFmpeg representation.",
    "Choose a positive finite frame rate in the encoder range.",
  );
}
