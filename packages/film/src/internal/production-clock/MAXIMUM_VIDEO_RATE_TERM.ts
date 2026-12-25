/**
 * The term bound FFmpeg's `av_parse_video_rate` passes to its rational
 * approximation: the largest numerator or denominator a parsed rate keeps.
 *
 * @reference [FFmpeg](https://github.com/FFmpeg/FFmpeg): the bound
 */
export const MAXIMUM_VIDEO_RATE_TERM: bigint = 1_001_000n;
