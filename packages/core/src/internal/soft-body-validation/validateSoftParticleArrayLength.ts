import type { IAutoMovieViolationAppendSink } from "@automovie/interface";

/**
 * A particle-indexed array whose length must equal the lattice's own.
 */
export function validateSoftParticleArrayLength(
  out: IAutoMovieViolationAppendSink,
  path: string,
  label: string,
  actual: number,
  expected: number,
): void {
  if (actual !== expected)
    out.push(
      "type",
      path,
      `${label} must hold exactly ${expected} values, but held ${actual}`,
      actual,
    );
}
