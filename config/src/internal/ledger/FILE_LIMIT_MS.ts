/**
 * After this many milliseconds a test file counts as never ending.
 *
 * The slowest file that ended in a unit run on CI took 95 seconds, and the
 * longest limit that a single test states for itself is 15 minutes. This limit
 * lies above both, so it stops only a file that no test limit could stop: one
 * whose loop never gives back control.
 */
export const FILE_LIMIT_MS: number = 960_000;
