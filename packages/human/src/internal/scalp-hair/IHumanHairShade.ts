/** Light that a cut's own hair leaves at each of its points. */
export interface IHumanHairShade {
  /** Share of the sky's light, point by point, from zero to one. */
  readonly sky: Float32Array;

  /** Slope of the hair's density toward its open side, three numbers per point. */
  readonly tilts: Float32Array;
}
