/**
 * Verified bilateral symmetry of one baked contact joint pair: the right-side
 * entry mirrors the left-side entry, so its baked in-between targets are the
 * z-mirror copy of the left bake instead of an independent bake.
 *
 * The vertex table is a bijection between the two sides' region members,
 * proven by welding every right member's quantized rest position and hitting
 * it with the reflected rest position of every left member. Copying negates
 * the z displacement bit-exactly and leaves x and y untouched; surfaces are
 * never mirrored, so no winding or orientation hazard exists.
 */
export interface IHumanContactMirror {
  /** Index of the mirrored left-side entry in the same baked list. */
  source: number;

  /**
   * Left-side vertex -> right-side vertex, entries valid exactly for the
   * vertices of the left entry's contact regions; -1 elsewhere.
   */
  vertexMirror: Int32Array;
}
