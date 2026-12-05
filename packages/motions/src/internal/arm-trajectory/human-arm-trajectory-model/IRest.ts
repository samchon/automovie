import type { RestPart } from "./RestPart";

/**
 * A declared rest of one of the arm's segments on a bone of the same body
 * over the hold (a self-hug's forearm on the other forearm or the chest).
 */
export interface IRest {
  /**
   * The arm's segment.
   */
  part: RestPart;
  /**
   * The bone it lies on.
   */
  on: string;
}
