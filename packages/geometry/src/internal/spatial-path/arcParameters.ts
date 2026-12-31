import { DRAWN_DEVIATION } from "../drawn-deviation/DRAWN_DEVIATION";
import type { IPathSpan } from "./IPathSpan";

/** Scale-safe Euclidean norm of a 3D vector, avoiding underflow and overflow. */
function vecNorm(x: number, y: number, z: number): number {
  const m: number = Math.max(Math.abs(x), Math.abs(y), Math.abs(z));
  if (m === 0) return 0;
  const sx: number = x / m;
  const sy: number = y / m;
  const sz: number = z / m;
  return m * Math.sqrt(sx * sx + sy * sy + sz * sz);
}

/**
 * The parameters whose chords stand for a span when its length is measured.
 *
 * A chord over a step `h` leaves a cubic curve by at most `h² / 8` times the greatest
 * second derivative on that sub-span. Because `p''(t) = (1 - t)*a0 + t*a1` is affine in `t`,
 * its Euclidean norm is convex on every sub-span `[left, right]` and attains its maximum at
 * an endpoint. Marching inward from whichever remaining end has the greater `|p''|` certifies
 * `h² * max |p''| <= 8*deviation` on every step without retries and is strictly time-reversal
 * symmetric so reflection-symmetric closed 3D loops keep zero discretization holonomy.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): summing the chords of equal steps along the edge of a pattern
 * @param deviation Farthest a chord may stand from its curve, metres. Omitted, the
 *   position refinement of a film.
 * @returns The parameters with both ends, or null when an array cannot hold them.
 */
export function arcParameters(
  span: IPathSpan,
  deviation: number = DRAWN_DEVIATION,
): readonly number[] | null {
  // Keep the curvature and its allowance in the same units. Neither 6c
  // nor 8d has to be representable in the author's original length unit.
  const size = Math.max(
    Math.abs(span.quadratic.x), Math.abs(span.quadratic.y), Math.abs(span.quadratic.z),
    Math.abs(span.cubic.x), Math.abs(span.cubic.y), Math.abs(span.cubic.z),
    deviation,
  );
  if (size > Number.MAX_VALUE / 16) {
    if (size === Infinity) return null;
    const shrink = ({ x, y, z }: IPathSpan["quadratic"]) =>
      ({ x: x / 16, y: y / 16, z: z / 16 });
    return arcParameters({
      ...span,
      quadratic: shrink(span.quadratic),
      cubic: shrink(span.cubic),
    }, deviation / 16);
  }
  const a0x: number = 2 * span.quadratic.x;
  const a0y: number = 2 * span.quadratic.y;
  const a0z: number = 2 * span.quadratic.z;
  const s1x: number = 6 * span.cubic.x;
  const s1y: number = 6 * span.cubic.y;
  const s1z: number = 6 * span.cubic.z;
  const a1x: number = a0x + s1x;
  const a1y: number = a0y + s1y;
  const a1z: number = a0z + s1z;
  const bend0: number = vecNorm(a0x, a0y, a0z);
  const bend1: number = vecNorm(a1x, a1y, a1z);
  const bend: number = Math.max(bend0, bend1);
  const limit8: number = 8 * deviation;
  const uniformSteps: number = Math.max(
    1,
    Math.ceil(Math.sqrt(bend / limit8)),
  );
  // An array has at most 2^32 - 1 entries.
  if (!(uniformSteps < 0xffff_ffff)) return null;
  const slopeMag: number = vecNorm(s1x, s1y, s1z);
  if (uniformSteps <= 2 || slopeMag <= 1e-12 * bend) {
    return Array.from({ length: uniformSteps + 1 }, (_, i) => i / uniformSteps);
  }

  // Symmetric inward marching along convex |p''(t)|:
  // bendFromLeft(u) on (a0, a1) performs the exact same operations as bendFromRight(u) on (a1, a0).
  const bendFromLeft = (u: number): number => {
    const v: number = 1 - u;
    return vecNorm(v * a0x + u * a1x, v * a0y + u * a1y, v * a0z + u * a1z);
  };
  const bendFromRight = (u: number): number => {
    const v: number = 1 - u;
    return vecNorm(v * a1x + u * a0x, v * a1y + u * a0y, v * a1z + u * a0z);
  };

  const leftKnots: number[] = [0];
  const rightDists: number[] = [0];
  let leftDist: number = 0;
  let rightDist: number = 0;
  let bendL: number = bend0;
  let bendR: number = bend1;
  while (true) {
    const rem: number = 1 - (leftDist + rightDist);
    const peak: number = Math.max(bendL, bendR);
    if (rem <= 0 || peak === 0) break;
    const dt: number = Math.sqrt(limit8 / peak);
    if (rem <= dt) break;
    if (bendL > bendR) {
      const nextLeft: number = leftDist + dt;
      if (nextLeft <= leftDist || leftKnots.length + rightDists.length > uniformSteps) {
        return Array.from({ length: uniformSteps + 1 }, (_, i) => i / uniformSteps);
      }
      if (nextLeft >= 1 - rightDist) break;
      leftDist = nextLeft;
      leftKnots.push(leftDist);
      bendL = bendFromLeft(leftDist);
    } else if (bendR > bendL) {
      const nextRight: number = rightDist + dt;
      if (nextRight <= rightDist || leftKnots.length + rightDists.length > uniformSteps) {
        return Array.from({ length: uniformSteps + 1 }, (_, i) => i / uniformSteps);
      }
      if (leftDist >= 1 - nextRight) break;
      rightDist = nextRight;
      rightDists.push(rightDist);
      bendR = bendFromRight(rightDist);
    } else {
      if (2 * dt >= rem) {
        const mid: number = 0.5 * (leftDist + (1 - rightDist));
        if (mid > leftDist && mid < 1 - rightDist) leftKnots.push(mid);
        break;
      }
      const nextLeft: number = leftDist + dt;
      const nextRight: number = rightDist + dt;
      if (
        nextLeft <= leftDist ||
        nextRight <= rightDist ||
        leftKnots.length + rightDists.length + 1 > uniformSteps
      ) {
        return Array.from({ length: uniformSteps + 1 }, (_, i) => i / uniformSteps);
      }
      leftDist = nextLeft;
      rightDist = nextRight;
      leftKnots.push(leftDist);
      rightDists.push(rightDist);
      bendL = bendFromLeft(leftDist);
      bendR = bendFromRight(rightDist);
    }
  }
  const knots: number[] = leftKnots;
  for (let i: number = rightDists.length - 1; i >= 0; --i) {
    knots.push(1 - rightDists[i]!);
  }
  return knots;
}
