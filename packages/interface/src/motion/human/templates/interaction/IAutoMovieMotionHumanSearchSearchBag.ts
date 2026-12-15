import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";

/** Search the bag and extract the named item. */
export interface IAutoMovieMotionHumanSearchSearchBag {
  /** The found outcome; saved searches without a type find their item. */
  type?: "find";

  /** The open bag's subject. */
  bag: string;

  /** The item's subject, lying inside the bag. */
  item: string;

  /** The item's grip affordance. */
  handle: string;

  /**
   * Height from the bag's floor to its opening in metres, used as lift
   * distance.
   */
  depth: number;

  /** The reaching hand, right by default. */
  hand?: AutoMovieHumanSide;
}
