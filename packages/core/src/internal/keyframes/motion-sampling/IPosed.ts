import type { Angles } from "./Angles";

/**
 * A pose's angles by bone index, its last record of a bone and zero for an axis
 * left out, and its bones' indices in the order they first appear.
 */
export interface IPosed {
  order: number[];
  angles: (Angles | undefined)[];
}
