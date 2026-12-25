/** Light on the skin inside its canals over that on outer skin. */
export interface IHumanCanalLight {
  /** Share of the light thrown back per vertex, linear red, green and blue, one on outer skin. */
  readonly colors: Float32Array;

  /** Share of the surface's reflection per vertex, zero in a canal and on its rim, one elsewhere. */
  readonly gloss: Float32Array;
}
