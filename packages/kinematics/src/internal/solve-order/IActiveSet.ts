/** What holds at one second, or in the open time between two. */
export interface IActiveSet {
  /** Second at which it begins. */
  readonly start: number;

  /** Second at which it ends. For a single second it equals `start`. */
  readonly end: number;

  /** Numbers of the statements, rising. */
  readonly statements: Int32Array;
}
