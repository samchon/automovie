import type { Lowest } from "./Lowest";

/**
 * A solid as the floor reads it.
 */
export interface ISolid<Link extends string> {
  /**
   * Its id, the part's.
   */
  id: string;

  /**
   * The slot of its readings.
   */
  slot: number;

  /**
   * Its part's link, when the rig carries that part.
   */
  carrier: Link | undefined;

  /**
   * Its lowest point.
   */
  lowest: Lowest;
}
