/*
 * `kneelPhaseSequence`'s records.
 */
/**
 * A kneel's phase: its name, length and keys.
 */
export interface IKneelPhase {
  /**
   * The phase's name, the event it ends on.
   */
  name: string;

  /**
   * The phase's length, seconds.
   */
  duration: number;

  /**
   * The key state it starts from.
   */
  from: number;

  /**
   * The key state it ends at.
   */
  to: number;
}
