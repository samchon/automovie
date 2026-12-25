/**
 * One thing a frame draws, of any kind.
 *
 * Its maker states what the semantic mask needs: its name, whose it is and which
 * objects of the renderer hold it.
 */
export interface IAutoMovieRenderDrawable {
  /**
   * Semantic id, unique among everything the frame draws. The mask gives it one
   * colour.
   */
  readonly id: string;

  /** What it is, in the author's words, such as `smoke` or `hair`. */
  readonly kind: string;

  /** Name to show beside the id, or `null` for none. */
  readonly label: string | null;

  /** Semantic id of what it belongs to, such as `node:house`, or `null`. */
  readonly owner: string | null;

  /** Names of the renderer's objects that draw it and nothing else. */
  readonly nodes: readonly string[];
}
