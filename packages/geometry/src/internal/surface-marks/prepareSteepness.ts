/**
 * Prepare to read how steep a depth rises along the edges of a surface.
 *
 * Depths that nowhere rise steeper than a slope differ by no more than that slope between any two corners of
 * an even surface. So an edge that shows more proves that the matter stands too steep, however coarse the
 * triangles are. The plane of a triangle proves nothing: at the tip of a cone it is up to the root of 2
 * steeper than the cone, where the edges at the tip stand square to one another.
 *
 * Between two rows every depth changes evenly, so no slope between them is greater than the greater one of
 * both rows.
 *
 * @param broken Corners at which the depth ends in a step. Triangles with such a corner are left out.
 * @returns A reader of the square of the greatest rise over run among the edges of all triangles at the
 *   given corners.
 */
export function prepareSteepness(
  positions: Float64Array,
  indices: Uint32Array,
  broken: Uint8Array,
): (depths: Float64Array, corners: Iterable<number>) => number {
  /** Where the triangles of each corner start in `faces`. */
  const starts: Uint32Array = new Uint32Array(broken.length + 1);
  for (const corner of indices) ++starts[corner + 1]!;
  for (let corner: number = 0; corner < broken.length; ++corner)
    starts[corner + 1]! += starts[corner]!;
  const next: Uint32Array = starts.slice();
  const faces: Uint32Array = new Uint32Array(indices.length);
  for (let i: number = 0; i < indices.length; ++i)
    faces[next[indices[i]!]!++] = Math.floor(i / 3);
  /** The last visit that read each triangle. */
  const seen: Uint32Array = new Uint32Array(indices.length / 3);
  let visit: number = 0;

  return (depths, corners) => {
    let greatest: number = 0;
    ++visit;
    for (const corner of corners)
      for (let i: number = starts[corner]!; i < starts[corner + 1]!; ++i) {
        const face: number = faces[i]!;
        if (seen[face] === visit) continue;
        seen[face] = visit;
        const a: number = indices[3 * face]!;
        const b: number = indices[3 * face + 1]!;
        const c: number = indices[3 * face + 2]!;
        if (broken[a] === 1 || broken[b] === 1 || broken[c] === 1) continue;
        greatest = Math.max(
          greatest,
          steepnessOf(depths, a, b),
          steepnessOf(depths, b, c),
          steepnessOf(depths, c, a),
        );
      }
    return greatest;
  };

  function steepnessOf(depths: Float64Array, a: number, b: number): number {
    const x: number = positions[3 * b]! - positions[3 * a]!;
    const y: number = positions[3 * b + 1]! - positions[3 * a + 1]!;
    const z: number = positions[3 * b + 2]! - positions[3 * a + 2]!;
    const run: number = x * x + y * y + z * z;
    const rise: number = depths[b]! - depths[a]!;
    return run > 0 ? (rise * rise) / run : 0;
  }
}
