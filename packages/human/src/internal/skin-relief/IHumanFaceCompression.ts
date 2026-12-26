/**
 * Per-vertex facial skin compression measured from a mesh's expression morph targets.
 *
 * Each vertex carries the peak compressive strain accumulated across expressions and
 * the dominant unit direction along which the skin shortens. Wrinkles form across
 * that direction where strain is positive, without fixed anatomical zones.
 */
export interface IHumanFaceCompression {
  /** Peak compressive strain per vertex, normalized from zero to one. */
  readonly strain: Float32Array;
  /** Dominant unit compression direction in rest 3D space, three numbers per vertex. */
  readonly axis: Float32Array;
  /** True when at least one expression target compresses the surface above onset. */
  readonly active: boolean;
  /** True when at least one valid direct expression target is present on the mesh. */
  readonly hasExpressions: boolean;
}
