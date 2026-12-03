/**
 * How a ball joint's abduction ceiling rises with flexion: from the `abduction`
 * interval's `max` at neutral flexion to `max` at `flexion` degrees, linearly,
 * then held. Extension keeps the neutral ceiling.
 *
 * Norm: 0-45° abduction with the hip straight and 45-60° with the hip flexed
 * 90° (AAOS 1965, as tabulated by Cejudo, Sainz de Baranda, Santonja and Ayala
 * 2016, SporTK 5(1):35-46, Table 1).
 */
export interface IAutoMovieFlexedAbduction {
  /** The flexion at which the ceiling reaches `max`, degrees, above zero. */
  flexion: number;

  /**
   * The abduction ceiling at and beyond that flexion, in degrees, at least the
   * interval's own `max`.
   */
  max: number;
}
