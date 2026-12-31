import type { ISurfaceCarrier } from "./ISurfaceCarrier";

/** Something that can be the nearest between two shares of a way. */
export interface ISurfaceVisit {
  readonly one: ISurfaceCarrier;
  readonly from: number;
  readonly to: number;
  /** Whether nothing is nearer to the straight way there by more than rounding. */
  readonly isSure: boolean;
}
