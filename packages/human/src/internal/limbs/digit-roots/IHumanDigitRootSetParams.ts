import type { IHumanDigitRootSpec } from "./IHumanDigitRootSpec";

/**
 * Complete injectable digit-root attachment table partitioned by limb (`arm`
 * hand rays and `leg` foot rays) in merge order.
 *
 * Provisional limitation: concrete specimen presets populated with this
 * contract are `ESTIMATE` tables calibrated on a single subject.
 */
export interface IHumanDigitRootSetParams {
  /** Hand digit roots (thumb and four fingers) in merge order. */
  readonly arm: readonly IHumanDigitRootSpec[];
  /** Foot digit roots (hallux and four lesser toes) in merge order. */
  readonly leg: readonly IHumanDigitRootSpec[];
}
