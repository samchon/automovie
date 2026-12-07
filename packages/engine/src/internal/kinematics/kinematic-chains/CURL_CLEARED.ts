/**
 * Least bound gap, in metres, for a step to be skipped unread.
 *
 * A thousand times the distance readers' own location error and rounding, so
 * a step the bound clears reads a positive gap.
 */
export const CURL_CLEARED: number = 1e-6;
