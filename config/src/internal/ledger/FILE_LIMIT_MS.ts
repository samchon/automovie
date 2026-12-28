/**
 * After this many milliseconds of total wall-clock time a test file counts as
 * never ending.
 *
 * This bounds the whole file (loading, hooks and all tests combined) above the
 * longest single-step timeout declared by any test (15 minutes), so it stops
 * both a loop that never yields and a file whose cumulative wall time exceeds
 * the limit.
 */
export const FILE_LIMIT_MS: number = 960_000;
