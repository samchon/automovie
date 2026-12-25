import type { FrameDoubt } from "./FrameDoubt";
import type { IFramePlace } from "./IFramePlace";

/** A frame that a rule places from others. */
export interface IRuledFrame {
  /** Its place, and what moves it. */
  readonly value: IFramePlace;

  /**
   * Who carries it: the share of each input of the rule, in their order. They add
   * up to 1.
   *
   * A push on the frame acts at its origin, on each carrier by its share.
   */
  readonly shares: readonly number[];

  /** Why the rule names no single one, or `null`. */
  readonly doubt: FrameDoubt | null;
}
