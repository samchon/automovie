import type { AutoMovieBendStrategy } from "./AutoMovieBendStrategy";

/**
 * One lowering a self-target bend is chosen among.
 */
export interface ICandidate {
  /**
   * Whether the trunk aligns with the target.
   */
  alignTrunk: boolean;

  /**
   * The lowering strategy.
   */
  strategy: AutoMovieBendStrategy;

  /**
   * How near the shoulder must come to the target, metres.
   */
  reach: number;
}
