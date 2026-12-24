import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { DEG2RAD } from "../rotation/quaternion/DEG2RAD";
import type { ILoftSolid } from "./ILoftSolid";
import type { ILoftSolidReading } from "./ILoftSolidReading";
import { readLoftSolid } from "./readLoftSolid";

/**
 * Cosines of the angles, seen from the middle of the ball, under which two places
 * of the skin count as one. The first holds for the first step alone, where a
 * skin that is only a little hollow counts as flat: 32 and 20 degrees.
 */
const APART = { flat: cosBinary64(32 * DEG2RAD), same: cosBinary64(20 * DEG2RAD) } as const;
const STEPS: number = 30;

/**
 * Radius of the largest ball outside of a solid that touches its skin at one
 * vertex and enters it nowhere, up to a limit. In a fold it is half the width of
 * the fold, or the radius of its bottom. On a flat or raised skin it is the limit.
 *
 * The ball starts at the limit. While it holds a place of the skin, it shrinks
 * until it touches that place.
 *
 * @reference [The 3D medial axis transform of point clouds](https://github.com/tudelft3d/masbcpp): the shrinking ball and the angles that keep it from the noise of the skin
 */
export function measureLoftFold(solid: ILoftSolid, vertex: number, limit: number): number {
  const { positions, normals, rise } = solid;
  const at = (from: Float64Array, v: number): [number, number, number] => [from[3 * v]!, from[3 * v + 1]!, from[3 * v + 2]!];
  const [px, py, pz]: [number, number, number] = at(positions, vertex);
  const [nx, ny, nz]: [number, number, number] = at(normals, vertex);
  let radius: number = limit;
  for (let step = 0; step < STEPS; ++step) {
    const reading: ILoftSolidReading | null = readLoftSolid({ solid, root: 0 }, px + radius * nx, py + radius * ny, pz + radius * nz, radius);
    // The curved skin stands off its triangles by the rise at most.
    if (!reading || reading.distance >= radius - rise) break;
    const way: [number, number, number] = [-px, -py, -pz];
    reading.vertices.forEach((v, i) => at(positions, v).forEach((value, axis) => { way[axis]! += reading.shares[i]! * value; }));
    const square: number = way[0] * way[0] + way[1] * way[1] + way[2] * way[2];
    const ahead: number = way[0] * nx + way[1] * ny + way[2] * nz;
    if (ahead <= 0) break;
    const next: number = square / (2 * ahead);
    if (next >= radius) break;
    // Both places lie on the ball, so their way is a chord of it.
    const cosine: number = 1 - square / (2 * next * next);
    if (cosine > (step ? APART.same : APART.flat)) break;
    radius = next;
  }
  return radius;
}
