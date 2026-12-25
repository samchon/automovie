/**
 * The largest AVRational term, `INT_MAX`, with which FFmpeg's `av_d2q` retries
 * when the first bound reduces a rate's numerator or denominator to zero.
 *
 * @reference [FFmpeg](https://github.com/FFmpeg/FFmpeg): the bound
 */
export const MAXIMUM_AVRATIONAL_TERM: bigint = 2_147_483_647n;
