/** The time of one body between two of its cuts, in seconds. */
export interface IPiece {
  /** Number of the body. A request of loose things has a number behind all bodies. */
  readonly body: number;

  /** Second at which it begins. */
  readonly start: number;

  /** Second at which it ends. */
  readonly end: number;

  /** Whether the body begins with it. */
  readonly isFirst: boolean;
}
