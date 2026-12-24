/**
 * What a file of a package is for.
 *
 * - `test`: a suite.
 * - `fixture`: what only suites load.
 * - `tool`: a program of the package's own.
 * - `source`: everything else.
 */
export type SourceKind = "test" | "fixture" | "tool" | "source";
