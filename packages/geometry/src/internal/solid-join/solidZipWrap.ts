import { SOLID_ZIP_TWO_PI } from "./SOLID_ZIP_TWO_PI";

/** Reduce an angle step to `[-pi, pi)`. */
export function solidZipWrap(t: number): number {
  return t - SOLID_ZIP_TWO_PI * Math.round(t / SOLID_ZIP_TWO_PI);
}
