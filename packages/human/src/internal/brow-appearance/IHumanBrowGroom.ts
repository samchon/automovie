/** Hairs of a brow along its middle line, from its head at the nose over its body to its tail. */
export interface IHumanBrowGroom {
  /**
   * Locks on a millimetre of the line.
   *
   * @exclusiveMinimum 0
   */
  readonly perMm: number;

  /** Hairs of each lock. */
  readonly cluster: number;

  /** Pieces of each hair from root to tip. */
  readonly segments: number;

  /** Mean length of a hair, millimetres. */
  readonly length: { readonly head: number; readonly body: number; readonly tail: number };

  /** Width of the brow across its line at either end, metres. */
  readonly width: { readonly head: number; readonly tail: number };
}
