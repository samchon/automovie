/**
 * One motion sequence whose key boundaries refine the fixed clock.
 */
export interface ISequence {
  /**
   * Sequence length in seconds; one loop cycle when it loops.
   */
  duration: number;

  /**
   * What the sequence does after `duration`: nothing, repeat from its start or
   * reflect back over itself.
   */
  loop: "none" | "repeat" | "mirror";

  /**
   * Key times in sequence-local seconds, in any order.
   */
  times: readonly number[];
}
