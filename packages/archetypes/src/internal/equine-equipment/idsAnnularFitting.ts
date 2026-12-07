import { ANNULAR_FITTING_SEGMENTS } from "./ANNULAR_FITTING_SEGMENTS";

/*
 * A rigid collar or cuff made of convex cells around an open finite bore.
 */
/**
 * All part ids owned by the same rigid annular fitting.
 */
export function idsAnnularFitting(id: string): string[] {
  return Array.from(
    { length: ANNULAR_FITTING_SEGMENTS },
    (_: unknown, i: number): string => i === 0 ? id : `${id}-wall-${i}`,
  );
}
