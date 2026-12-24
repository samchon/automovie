import type { ISkinMiss } from "../skinning/ISkinMiss";

/** What one pose did to a skin's rest surface, in source vertex order. */
export interface ISkinSurface {
  /**
   * The rest displacement of each vertex in the correctives' reach, xyz in
   * `unit`s. Empty on a skin without correctives.
   */
  readonly corrected: Int16Array;

  /** Metres of one step of a corrected displacement. */
  readonly unit: number;

  /**
   * The unit normal of each vertex in the correctives' reach, xyz in 32,767ths.
   * Empty before the surface is shaded.
   */
  readonly shading: Int16Array;

  /**
   * The displacements of the vertices that the correctives move, xyz in metres,
   * which shading reads. Null at rest and once the surface is shaded.
   */
  readonly offsets: Float64Array | null;

  /** Source vertices that the contact or the strain moved. */
  readonly vertices: Int32Array;

  /** Rest displacement of each entry of `vertices`, xyz. */
  readonly shifts: Float64Array;

  /** Source vertices that the strain shaded anew. */
  readonly shaded: Int32Array;

  /** Change of the rest normal of each entry of `shaded`, xyz. */
  readonly turns: Float32Array;

  /** What the surface does not meet of its strain. Absent where it meets all. */
  readonly missed?: ISkinMiss;
}
