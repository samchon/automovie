import type { SeedPoint } from "./SeedPoint";

/**
 * A direction every cap admits, and how near it lies to the original.
 */
export interface IBest {
  point: SeedPoint;
  score: number;
}
