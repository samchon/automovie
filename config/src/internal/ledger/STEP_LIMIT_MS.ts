/**
 * After this many milliseconds one step of a test file counts as never ending:
 * its loading, the hooks of one suite or one test.
 *
 * The longest step of the unit runs on CI is the build of a whole person, which
 * took 123 seconds. This limit is about twice that, for a machine at half the
 * speed.
 */
export const STEP_LIMIT_MS: number = 240_000;
