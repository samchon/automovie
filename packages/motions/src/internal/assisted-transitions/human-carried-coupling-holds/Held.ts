import type { Taken } from "../Taken";

/**
 * What a bearer's left and right hands take; null for a free hand.
 */
export type Held = readonly [Taken | null, Taken | null];
