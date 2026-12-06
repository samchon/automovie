/**
 * A speed refusal's span: what it had and what it needs, seconds.
 */
export interface ISpan {
  /** The refusing arm group; none for any other refusal. */
  group: number | undefined;

  /** The span it had. */
  had: number;

  /** The least span it needs. */
  needs: number;
}
