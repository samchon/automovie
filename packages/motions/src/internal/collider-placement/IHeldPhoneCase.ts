import type { IHeldPhoneGap } from "./IHeldPhoneGap";

/**
 * One collider segment the displayed check reads: the index of its bone, whether
 * it is the skull's or an arm's, and each arm shape's distance to each skull
 * shape.
 */
export interface IHeldPhoneCase {
  skull: boolean;
  arm: boolean;
  gaps: IHeldPhoneGap[][];
}
