/**
 * How far a skin vertex may lie from the template and still match it, metres.
 *
 * Source: rin-23/RobustSkinWeightsTransferCode a60263c (MIT),
 * `src/sphere_to_plane_transfer.py`: 0.05 of the diagonal of the target's
 * bounding box.
 *
 * @param positions The skin's rest vertices, xyz triples in metres.
 */
export function measureHumanBodyMatchReach(
  positions: ArrayLike<number>,
): number {
  let lowX: number = Infinity;
  let lowY: number = Infinity;
  let lowZ: number = Infinity;
  let highX: number = -Infinity;
  let highY: number = -Infinity;
  let highZ: number = -Infinity;
  const length: number = positions.length;
  for (let i: number = 0; i + 2 < length; i += 3) {
    const x: number = positions[i]!;
    const y: number = positions[i + 1]!;
    const z: number = positions[i + 2]!;
    if (x < lowX) lowX = x;
    if (x > highX) highX = x;
    if (y < lowY) lowY = y;
    if (y > highY) highY = y;
    if (z < lowZ) lowZ = z;
    if (z > highZ) highZ = z;
  }
  return 0.05 * Math.hypot(highX - lowX, highY - lowY, highZ - lowZ);
}
