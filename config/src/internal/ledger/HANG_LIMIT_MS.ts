/**
 * After this many milliseconds a test counts as hanging.
 *
 * It only guards a run against a test that never returns, so it says nothing
 * about how fast a test should be: the cost of a calculation is judged by
 * counting its work. No suite was measured for it. A package whose test is
 * known to take longer states its own limit.
 */
export const HANG_LIMIT_MS: number = 120_000;
