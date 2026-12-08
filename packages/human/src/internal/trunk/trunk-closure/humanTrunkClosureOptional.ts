import type { IAutoMovieLoftRelief } from "@automovie/interface";

import { humanTrunkFeaturesGuarded } from "../trunk-features/humanTrunkFeaturesGuarded";

/**
 * An optional feature's windows while the tapes and paths close, or none
 * when it breaks its contract: the closure then reads the base there, as
 * the figure will, and the final feature list records the break once.
 * Parameter producer: The feature's name.
 * Parameter make: The feature's windows.
 * Returns: The windows, or none.
 */
export function humanTrunkClosureOptional(
  producer: string,
  make: () => IAutoMovieLoftRelief[],
): IAutoMovieLoftRelief[] {
  return humanTrunkFeaturesGuarded(producer, 0, [], make);
}
