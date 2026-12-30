/** One body that needs the movement of another one for a time. A request of loose things counts as a body behind all others. */
export interface IBodyReading {
  /** Number of the body that reads. */
  readonly reader: number;

  /** Number of the body that is read. */
  readonly body: number;

  /** Second at which it begins to read. */
  readonly from: number;

  /** Last second at which it reads. */
  readonly to: number;

  /** Whether it reads already at `from`, and not only behind it. */
  readonly closed: boolean;

  /** The one second at which the other body is read, or `null` when it is read all the time. */
  readonly at: number | null;

  /** Whether both are solved together in the whole of this time. */
  readonly mutual: boolean;

  /** A later frame can use the pose preview instead if waiting for its movement would close a cycle. */
  readonly preview?: true;
}
