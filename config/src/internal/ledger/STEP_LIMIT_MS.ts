/**
 * Default milliseconds after which one open step of a test file counts as never
 * ending: its loading, the hooks of one suite or one test.
 *
 * A test, suite hook or package configuration that declares a longer finite
 * timeout extends that step's limit up to `FILE_LIMIT_MS`.
 */
export const STEP_LIMIT_MS: number = 240_000;
