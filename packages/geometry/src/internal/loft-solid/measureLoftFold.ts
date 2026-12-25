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
  const { positions, normals, rise, bounds } = solid;
  const o: number = 3 * vertex;
  const px: number = positions[o]!;
  const py: number = positions[o + 1]!;
  const pz: number = positions[o + 2]!;
  const nx: number = normals[o]!;
  const ny: number = normals[o + 1]!;
  const nz: number = normals[o + 2]!;
  // A fixed exterior point strictly outside the solid's root AABB avoids
  // full solid-angle summation on every shrinking-ball step.
  const middle = {
    x: bounds[3]! + 1 + 0.13 * (bounds[3]! - bounds[0]! + 1),
    y: bounds[1]! + 0.37 * (bounds[4]! - bounds[1]! + 1),
    z: bounds[2]! + 0.29 * (bounds[5]! - bounds[2]! + 1),
    turns: 0,
  };
  const query = { solid, root: 0, middle } as const;
  let radius: number = limit;
  for (let step = 0; step < STEPS; ++step) {
    const reading: ILoftSolidReading | null = readLoftSolid(
      query,
      px + radius * nx,
      py + radius * ny,
      pz + radius * nz,
      radius,
    );
    // The curved skin stands off its triangles by the rise at most.
    if (!reading || reading.distance >= radius - rise) break;
    const [v0, v1, v2] = reading.vertices;
    const [s0, s1, s2] = reading.shares;
    const wx: number = s0 * positions[3 * v0]! + s1 * positions[3 * v1]! + s2 * positions[3 * v2]! - px;
    const wy: number = s0 * positions[3 * v0 + 1]! + s1 * positions[3 * v1 + 1]! + s2 * positions[3 * v2 + 1]! - py;
    const wz: number = s0 * positions[3 * v0 + 2]! + s1 * positions[3 * v1 + 2]! + s2 * positions[3 * v2 + 2]! - pz;
    const square: number = wx * wx + wy * wy + wz * wz;
    const ahead: number = wx * nx + wy * ny + wz * nz;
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
