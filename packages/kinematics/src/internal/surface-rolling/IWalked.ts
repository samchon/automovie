import type { IRollView } from "./IRollView";

/** A stretch as it was walked. */
export interface IWalked {
  /** The body at every step, apart from cut to cut, each with both of its ends. */
  readonly stretches: readonly (readonly IRollView[])[];

  /** What has been reached at the end. */
  readonly state: Float64Array;

  /** By how much a coordinate was turned at once at the begin. */
  readonly set: ReadonlyMap<number, number>;

  /** Greatest distance of a touch from what turns it, metres. */
  readonly reach: number;
}
