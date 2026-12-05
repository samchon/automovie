import type { Cover as HumanArmConnectCover } from "./Cover";

/**
 * A configuration's validity with the margin it leaves.
 */
export interface IReading<State> {
  /**
   * Null where the configuration is invalid, exactly where the query's `valid`
   * is false; otherwise whether another configuration is valid by this reading
   * alone, true only where it is (false asks for its own reading).
   */
  cover: (q: readonly number[]) => HumanArmConnectCover<State> | null;

  /**
   * What a reading of another compares of a configuration.
   */
  state: (q: readonly number[]) => State;
}
