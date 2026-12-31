import type { IAutoMovieQuaternion } from "@automovie/interface";

import {
  addMotionKeyFractions,
  compareMotionKeyFractions,
  integerMotionKeyCoefficients,
  subtractMotionKeyFractions,
  toMotionKeyFraction,
  type IMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import type { ISurfaceGapBody } from "../surface-gap/ISurfaceGapBody";
import { rotateFractions } from "./rotateFractions";

/**
 * Test one seed per disjoint component in the volume's frame. A vertical
 * ray works for both closed meshes and grounds without a bottom. Keep
 * the relative displacement exact even when its rounded value would
 * place the seed on a wall.
 */
export function enclosesTraveller(
  volume: ISurfaceGapBody,
  origin: readonly IMotionKeyFraction[],
  frame: IAutoMovieQuaternion,
  other: ISurfaceGapBody,
  at: readonly IMotionKeyFraction[],
  rotation: IAutoMovieQuaternion,
): boolean {
  if (volume.holds === "nothing") return false;
  const { nodes, corners } = volume;
  const { seeds } = other;
  for (let i: number = 0; i < seeds.length; i += 3) {
    const offset = rotateFractions(rotation,
      [toMotionKeyFraction(seeds[i]!), toMotionKeyFraction(seeds[i + 1]!), toMotionKeyFraction(seeds[i + 2]!)], false);
    const point = rotateFractions(frame,
      offset.map((x, k) => addMotionKeyFractions(x, subtractMotionKeyFractions(at[k]!, origin[k]!))), true);
    if (inside(0, point)) return true;
  }
  return false;

  function inside(node: number, point: readonly IMotionKeyFraction[]): boolean {
    const start: number = 8 * node;
    for (const axis of [0, 2] as const)
      if (compareMotionKeyFractions(point[axis]!, toMotionKeyFraction(nodes[start + axis]!)) < 0 ||
          compareMotionKeyFractions(point[axis]!, toMotionKeyFraction(nodes[start + 3 + axis]!)) > 0) return false;
    if (compareMotionKeyFractions(point[1]!, toMotionKeyFraction(nodes[start + 4]!)) >= 0) return false;
    const begin: number = nodes[start + 6]!;
    const count: number = nodes[start + 7]!;
    if (count === 0) return inside(node + 1, point) !== inside(begin, point);
    let odd: boolean = false;
    for (let face: number = begin; face < begin + count; ++face) {
      const coordinates: IMotionKeyFraction[] = [];
      for (let k: number = 0; k < 9; ++k)
        coordinates.push(subtractMotionKeyFractions(toMotionKeyFraction(corners[face * 9 + k]!), point[k % 3]!));
      if (crosses(integerMotionKeyCoefficients(coordinates))) odd = !odd;
    }
    return odd;
  }
}

/** Project onto x,z. A symbolic (+epsilon,+epsilon²) picks one side of a shared edge. */
function crosses(p: readonly bigint[]): boolean {
  const area = (a: number, b: number): bigint => p[a]! * p[b + 2]! - p[a + 2]! * p[b]!;
  const a: bigint = area(3, 6);
  const b: bigint = area(6, 0);
  const c: bigint = area(0, 3);
  const total: bigint = a + b + c;
  if (total === 0n) return false;
  const positive: boolean = total > 0n;
  function side(value: bigint, i: number, j: number): boolean {
    if (value !== 0n) return (value > 0n) === positive;
    const dz: bigint = p[i + 2]! - p[j + 2]!;
    return (dz === 0n ? p[j]! > p[i]! : dz > 0n) === positive;
  }
  if (!side(a, 3, 6) || !side(b, 6, 0) || !side(c, 0, 3)) return false;
  const height: bigint = a * p[1]! + b * p[4]! + c * p[7]!;
  return positive ? height > 0n : height < 0n;
}
