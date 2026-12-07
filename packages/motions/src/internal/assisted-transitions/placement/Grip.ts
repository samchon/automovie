import type { HeldRegion } from "./HeldRegion";

/**
 * The borne regions held by the bearer's left and right hands.
 */
export type Grip = readonly [HeldRegion, HeldRegion];
