import type { SourceKind } from "./SourceKind";

/**
 * Say what a source or its declaration is for, from where it lies.
 *
 * @param file The path below its package, such as `src/internal/test/box.ts`.
 * A suite is known by its name alone, so its path may start anywhere.
 */
export function classifySource(file: string): SourceKind {
  if (/\.test\.(?:d\.)?[cm]?tsx?$/u.test(file)) return "test";
  if (/^(?:src|lib)\/internal\/test\//u.test(file)) return "fixture";
  if (/^(?:src|lib)\/executable\//u.test(file)) return "tool";
  return "source";
}
