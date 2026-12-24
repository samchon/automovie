/** Why a balanced lean has no curve. */
export interface ILeanFault {
  /** The way runs along its up direction, its bend jumps, or the tolerance asks for too much. */
  readonly fault: "upward" | "jump" | "count";

  /** Second since the begin at which it was found. */
  readonly second: number;

  /** Degrees by which the lean jumps, or the number of pieces. */
  readonly value: number;
}
