/**
 * One refusing source: its replans so far, and its last refusal's span at the
 * time scale it was prepared at.
 */
export interface ISource {
  /** The refusing arm group; none for any other refusal. */
  group: string | number | undefined;

  /** How many replans it has had. */
  replans: number;

  /** The time scale. */
  tempo: number;

  /** The span it had, seconds. */
  had: number;
}
