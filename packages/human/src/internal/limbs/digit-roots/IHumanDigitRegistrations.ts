import type { IHumanDigitRootSpec } from "./IHumanDigitRootSpec";

/**
 * Ordered registration inputs for rays whose proximal extensions are already
 * in the neutral skin. Root stations, reaches and buried lengths belong to
 * the source wall and cannot be changed during registration.
 */
export interface IHumanDigitRegistrations {
  /** Hand rays in merge order, from radial to ulnar across the fan. */
  readonly arm: readonly Omit<IHumanDigitRootSpec, "root">[];
  /** Foot rays in merge order, from medial to lateral across the fan. */
  readonly leg: readonly Omit<IHumanDigitRootSpec, "root">[];
}
