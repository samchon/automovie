import * as implementation from "../../internal/loft/engineLoftTopology";

/**
 * Index connectivity shared by lofted ring meshes: the zipper that stitches two
 * closed rings of different vertex counts and the fan that caps one ring. It
 * writes only vertex indices, so the caller keeps its own positions, units,
 * normals and seams.
 */
export namespace AutoMovieGeometryLoftTopology {
  /**
   * Append the triangles that stitch a lower ring to an upper ring, walking
   * both in ascending phase. Phases are radians, reduced to `[0, 2pi)`, and
   * each ring starts at its least phase; on equal next phases the lower ring
   * advances first. Each triangle is wound lower, upper, then the next vertex
   * of the ring that advanced. A ring of one vertex closes the other with a fan.
   */
  export function zipper(
    indices: number[],
    lower: readonly number[],
    lowerPhases: readonly number[],
    upper: readonly number[],
    upperPhases: readonly number[],
  ): void {
    return implementation.zipper(
      indices,
      lower,
      lowerPhases,
      upper,
      upperPhases,
    );
  }

  /**
   * Append the fan that closes one ring at an apex vertex. A top cap winds
   * apex, next, current; a bottom cap winds apex, current, next, so both face
   * away from the loft.
   */
  export function cap(
    indices: number[],
    ring: readonly number[],
    apex: number,
    top: boolean,
  ): void {
    return implementation.cap(indices, ring, apex, top);
  }
}
