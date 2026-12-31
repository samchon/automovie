import type { ISeparationGap } from "./ISeparationGap";

/** Two placed spheres on one exact grid of spacing 2 to the power scale. */
export interface ISphereSeparationGrid extends ISeparationGap {
  /** Radii in slots 1 and 2, world centres in slots 3 to 5 and 6 to 8. */
  readonly grid: bigint[];
  /** A supporting direction when the core point coincides with the query. */
  readonly direction?: readonly bigint[];
  /** Distinct supporting directions attain the same separation. */
  readonly several?: boolean;
  /** A coordinate fixed on both supporting faces, rounded after placement. */
  readonly axial?: {
    readonly axis: "x" | "y" | "z";
    readonly first: number;
    readonly second: number;
    readonly middle: number;
  };
}
