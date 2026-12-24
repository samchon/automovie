/**
 * How a ball joint's range on one axis changes with flexion: from that axis's
 * interval at neutral flexion to `min` and `max` at `flexion` degrees,
 * linearly, then held. Extension keeps the neutral range.
 *
 * Norms: a hip abducts 0-45° straight and 45-60° flexed 90° (AAOS 1965, as
 * tabulated by Cejudo, Sainz de Baranda, Santonja and Ayala 2016, SporTK
 * 5(1):35-46, Table 1); it rotates externally 48.3° extended and 58.9° flexed
 * 90°, its internal rotation unchanged (Ore, Nasic and Riad 2020, Heliyon
 * 6(8):e04713, Table 2, goniometry).
 *
 * @todo Waits for the engine's one joint family, whose numbered coordinates
 *   each have an axis, a range and a unit. Then that joint replaces this type,
 *   and a clinical word is the label of a coordinate.
 */
export interface IAutoMovieFlexedCeiling {
  /**
   * The flexion at which the range reaches `min` and `max`, degrees, above
   * zero.
   *
   * @exclusiveMinimum 0
   */
  flexion: number;

  /**
   * The ceiling at and beyond that flexion, in degrees, at least the
   * interval's own `max`.
   */
  max: number;

  /**
   * The least value at and beyond that flexion, in degrees, at most the
   * interval's own `min`. Absent, the interval's `min` holds at every flexion.
   */
  min?: number;
}
