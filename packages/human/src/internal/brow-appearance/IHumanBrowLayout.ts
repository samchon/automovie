/** Hairs of one brow seen from the front, before the skin carries them. */
export interface IHumanBrowLayout {
  /**
   * Distance from the midline, height and stand off the skin of each vertex,
   * metres, by hair, then row from root to tip, then edge.
   */
  readonly places: Float64Array;

  /** Shade of each hair, from 0.43 to 0.96. */
  readonly shades: Float32Array;
}
