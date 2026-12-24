import type { AutoMovieStagingUnit } from "@automovie/interface";

/** What a cubic may not leave. */
export interface ICubicBounds {
  /** Least value, or negative infinity. */
  readonly least: number;

  /** Greatest value, or infinity. */
  readonly most: number;

  /** How far beyond them still counts as inside. 0 for a limit that is exact. */
  readonly tolerance: number;

  /** The miss that counts as one when it is compared with others. */
  readonly scale: number;

  /** Unit of the values. */
  readonly unit: AutoMovieStagingUnit;
}
