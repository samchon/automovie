import type { IMomentRing } from "./IMomentRing";

/**
 * What one network answers.
 *
 * - `found`: seconds, and by how much every bound that may give way did.
 * - `ring`: bounds that contradict each other. With `split` one of them is a part of a
 *   need that several passes share, so another division of it might still have held.
 * - `coarse`: the seconds are too large to be told apart within the slack.
 * - `open`: moments at a share did not come to rest.
 */
export type MomentAnswer =
  | { readonly type: "found"; readonly seconds: Float64Array; readonly giving: number }
  | { readonly type: "ring"; readonly ring: IMomentRing; readonly split: boolean }
  | { readonly type: "coarse" }
  | { readonly type: "open" };
