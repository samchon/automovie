import type { INearRay } from "./INearRay";

/** A line turned into a solid's frame, rounded with its error and exact on demand. */
export interface IRayLine {
  /** The rounded line, absent where its error has no bound. */
  near: INearRay | undefined;

  /**
   * The exact line on one integer grid: three coordinates of the point, three of the
   * direction and the unit. The first call calculates it and later calls return it.
   */
  grid: () => readonly bigint[];
}
