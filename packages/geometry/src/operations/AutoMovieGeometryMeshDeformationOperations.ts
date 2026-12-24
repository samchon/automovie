import { assertDeformedTriangles as internalAssertDeformedTriangles } from "../internal/mesh-deformation/assertDeformedTriangles";
import { createMeshDeformer as internalCreateMeshDeformer } from "../internal/mesh-deformation/createMeshDeformer";

export namespace AutoMovieGeometryMeshDeformationOperations {
  /**
   * Admit every emitted triangle of a deformed mesh by area and orientation.
   *
   * For each triangle of `indices`, the source and deformed area vectors over
   * the same three vertices must be finite and nonzero. The source unit normal
   * is transported through each corner's cofactor matrix (row-major, nine
   * entries per vertex) and must stay finite and nonzero there, its direction
   * kept by rescaling when only its norm overflows; the deformed normal must
   * agree positively with the sum of the three unit transported normals.
   * Positions are flat XYZ in one frame. A failure throws and names the
   * triangle ordinal, and for a transport failure the vertex; inputs are read
   * only. Every index must address a vertex of all four arrays.
   *
   * Compare a straight output face with the differential orientation of its
   * source face. Cofactors are det(J) * inverse(J)-transpose, so their positive
   * scalar does not alter orientation. Normalizing each transported face normal
   * before summation gives every corner equal weight, independent of local area
   * stretch. Comparing old and new area vectors directly would incorrectly
   * refuse an orientation-preserving bend that turns the face through 90
   * degrees.
   *
   * Cross products have square-metre units; normalized orientation is unitless.
   * No absolute area epsilon excludes a small but representable triangle. A
   * collapsed or opposing sampled face needs finer tessellation or a different
   * field, even when all of its endpoint Jacobians remain positive.
   */
  export const assertDeformedTriangles = internalAssertDeformedTriangles;

  /**
   * Compile compact deformation fields into an operation that deforms a mesh.
   *
   * Each field moves points inside its axis-aligned ellipsoid by its
   * displacement plus its stretch times the offset from its centre, weighted by
   * `(1 - r^2)^3` of the normalized radius `r` and zero outside. Every vertex
   * uses the same summed map, and normals are transported by its analytic
   * cofactor (inverse-transpose) matrix, so splitting one skin into material
   * regions cannot open a lighting seam. UVs, triangle identities and skin
   * bindings are kept; physical source correspondence is copied and checked
   * before and after, so a vertex-specific influence cannot separate declared
   * aliases, while a mesh without it keeps welding by current position. Fields
   * are copied at compile time; meshes and influences are only read, and each
   * call returns a new mesh.
   *
   * An optional influence supplies, per vertex, a mask weight `f` in [0, 1] and
   * its gradient in inverse metres. For displacement `d` the composed map is
   * `p
   *
   * - F d`with Jacobian`I + f (J - I) + outer(d, grad f)`. Apply an attachment
   *   mask here, before the orientation checks, rather than scaling the
   *   returned displacement afterwards and invalidating the checked geometry.
   *   The caller owns the samples' provenance and their behaviour between
   *   vertices.
   *
   * A call gives the mesh as it comes out, with an error beside it for each of
   * these: a field with a nonpositive radius, which moves nothing; normals not
   * aligned to the positions, which are left out; a wrong influence count,
   * where a vertex without a sample moves with the whole field; an influence
   * outside its range, which counts as the nearest one inside; vertices that
   * overflow, which stay in place; vertices where the map reverses or flattens
   * the surface; emitted triangles that collapse or disagree with their source
   * orientation transported by their three vertex Jacobians; and a source
   * correspondence that does not hold, which is left out. The check of the
   * triangles is one of tessellation, not a global self-intersection test or a
   * proof of the field between vertices.
   *
   * @param fields Deformation fields in the mesh's local metre frame.
   * @returns The deformation operation. Its value is `null` only when the
   *   positions and indices make no whole triangles.
   */
  export const createMeshDeformer = internalCreateMeshDeformer;
}
