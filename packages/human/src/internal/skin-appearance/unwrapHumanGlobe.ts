/**
 * Lay a globe on a square image centred on its gaze axis.
 *
 * The globe looks along local +X about its centre. Its front hemisphere is an
 * orthogonal projection along the gaze, so the iris keeps its round shape and
 * even scale. The back hemisphere, which only shows the sclera, is squeezed into
 * a ring around it. Each vertex has one image place, so no vertex is split.
 * A vertex on the back pole has no direction to take there. The triangles around
 * it cross the image, so the pole itself must stay inside the orbit, unseen.
 *
 * @param positions The globe's vertices about its centre, local frame, metres.
 * @returns Two texture coordinates per vertex: wearer right, then up.
 */
export function unwrapHumanGlobe(positions: ArrayLike<number>): Float32Array {
  const count: number = positions.length / 3;
  let equator: number = 0;
  for (let v: number = 0; v < positions.length; v += 3)
    equator =
      Math.max(equator, Math.hypot(positions[v + 1]!, positions[v + 2]!));
  if (!(equator > 0)) throw new RangeError("A globe needs a positive radius.");
  const uvs: Float32Array = new Float32Array(2 * count).fill(0.5);
  for (let v: number = 0; v < count; ++v) {
    const y: number = positions[3 * v + 1]!;
    const z: number = positions[3 * v + 2]!;
    const rho: number = Math.hypot(y, z);
    if (rho === 0) {
      // The back pole has no direction, so it takes the outer ring's edge.
      if (positions[3 * v]! < 0) uvs[2 * v] = 1;
      continue;
    }
    const radius: number = positions[3 * v]! >= 0
      ? (FRONT * rho) / equator
      : 0.5 - ((0.5 - FRONT) * rho) / equator;
    uvs[2 * v] = 0.5 + (radius * z) / rho;
    uvs[2 * v + 1] = 0.5 + (radius * y) / rho;
  }
  return uvs;
}

/** Image radius of the equator. The iris then spans about 0.22, near UMA's. */
const FRONT: number = 0.45;
