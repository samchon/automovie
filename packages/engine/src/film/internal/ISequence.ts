/*
 * One motion sequence whose key boundaries refine the fixed clock.
 */
export interface ISequence {
  /*
   * Sequence length in seconds; one loop cycle when it loops.
   */
  duration: number;

  /*
   * Whether the sequence repeats from its start after `duration`.
   */
  loop: boolean;

  /*
   * Key times in sequence-local seconds, in any order.
   */
  times: readonly number[];
}
