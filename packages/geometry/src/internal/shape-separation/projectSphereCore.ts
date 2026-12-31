import { projectTriangleGrid } from "../triangle-geometry/projectTriangleGrid";
import type { ISeparationCore } from "./ISeparationCore";
import type { ISphereSeparationGrid } from "./ISphereSeparationGrid";
import { sphereSeparationGrid } from "./sphereSeparationGrid";

/**
 * Find the rational support of a hull nearest a sphere centre.
 *
 * Compare squared projections on all boundary simplices before rounding.
 * An interior centre needs the opposite normal and a negative distance
 * to the same nearest boundary. Verify the supporting plane in either case.
 */
export function projectSphereCore(
  hull: ISeparationCore,
  placed: Float64Array,
  at: number,
  sphere: ISeparationCore,
  frame: Float64Array,
  index: number,
  reverse: boolean,
): ISphereSeparationGrid | undefined {
  const vertices: Float64Array = hull.source ?? hull.corners ?? hull.offsets ?? hull.vertices;
  const { grid, scale } = sphereSeparationGrid(
    placed, at, frame, index, ZERO, 0, sphere.source ?? sphere.corners ?? sphere.vertices, 0,
    hull.radius, sphere.radius, false, hull.origin ?? (hull.offsets ? hull.centre : undefined),
    sphere.origin, vertices, hull.translationError, sphere.translationError, hull.turns, sphere.turns,
  );
  const start: number = grid.length - vertices.length;
  const triangle: bigint[] = new Array<bigint>(10);
  triangle[9] = 1n;
  let several: boolean = false;
  let direction: bigint[] | undefined;
  let best: bigint = 0n;
  let divisor: bigint = 0n;
  if (hull.count === 2) project(0, 1, 1);
  else for (let face: number = 0; face + 1 < hull.starts.length; ++face) {
    const first: number = hull.starts[face]!;
    const end: number = hull.starts[face + 1]!;
    for (let i: number = first + 2; i < end; ++i)
      project(hull.loops[first]!, hull.loops[i - 1]!, hull.loops[i]!);
  }
  if (divisor === 0n) return undefined;
  if (best === 0n && !direction) {
    // A point on a segment admits every perpendicular. Cross the
    // segment with a coordinate axis that is not parallel to it.
    const x = grid[start + 3]! - grid[start]!;
    const y = grid[start + 4]! - grid[start + 1]!;
    direction = x || y ? [y, -x, 0n] : [1n, 0n, 0n];
    several = true;
  }
  let interior: boolean = false;
  let exterior: boolean = false;
  // The projected point and all radii now have the same denominator.
  for (let k: number = 0; k < 3; ++k) grid[6 + k] = grid[6 + k]! * divisor;
  for (let i: number = start; i < grid.length; i += 3) {
    let side: bigint = 0n;
    for (let k: number = 0; k < 3; ++k) {
      const anchor: bigint = grid[3 + k]!;
      const component = direction ? direction[k]! : grid[6 + k]! - anchor;
      side += component * (grid[i + k]! * divisor - anchor);
    }
    if (side > 0n) interior = true;
    if (side < 0n) exterior = true;
    if (interior && exterior) return undefined;
  }
  if (direction) {
    if (interior !== reverse) direction = direction.map((value) => -value);
    interior = false;
  }
  grid[1] = grid[1]! * divisor;
  grid[2] = grid[2]! * divisor;
  if (reverse) {
    swap(1, 2);
    for (let k: number = 0; k < 3; ++k) swap(3 + k, 6 + k);
  }
  grid.length = 9;
  return {
    grid, squared: best * divisor, radius: grid[1]! + grid[2]!, scale, denominator: divisor,
    interior, several, ...(direction && { direction }),
  };

  function project(a: number, b: number, c: number): void {
    const base: number = start + 3 * a;
    for (let k: number = 0; k < 3; ++k) {
      const origin: bigint = grid[base + k]!;
      triangle[k] = grid[6 + k]! - origin;
      triangle[k + 3] = grid[start + 3 * b + k]! - origin;
      triangle[k + 6] = grid[start + 3 * c + k]! - origin;
    }
    const candidate = projectTriangleGrid(triangle);
    const order = candidate.residual * divisor - best * candidate.divisor;
    if (order > 0n) return;
    const tie = divisor !== 0n && order === 0n;
    if (candidate.residual === 0n && hull.count > 2) {
      const normal = [
        triangle[4]! * triangle[8]! - triangle[5]! * triangle[7]!,
        triangle[5]! * triangle[6]! - triangle[3]! * triangle[8]!,
        triangle[3]! * triangle[7]! - triangle[4]! * triangle[6]!,
      ];
      const axis = normal.findIndex((v) => v !== 0n);
      if (axis >= 0) {
        if (!direction) direction = normal;
        else {
          const prior = direction;
          if (prior[axis]! * normal[axis]! <= 0n ||
            normal.some((v, k) => v * prior[axis]! !== prior[k]! * normal[axis]!))
            several = true;
        }
      }
    }
    if (tie) {
      // Adjacent triangles in the same face may share the same foot.
      for (let k: number = 0; k < 3; ++k) {
        const p = grid[base + k]! * candidate.divisor +
          candidate.s * triangle[3 + k]! + candidate.t * triangle[6 + k]!;
        if (p * divisor !== grid[3 + k]! * candidate.divisor) several = true;
      }
      return;
    }
    several = false;
    divisor = candidate.divisor;
    best = candidate.residual;
    for (let k: number = 0; k < 3; ++k)
      grid[3 + k] = grid[base + k]! * divisor +
        candidate.s * triangle[3 + k]! + candidate.t * triangle[6 + k]!;
  }

  function swap(i: number, j: number): void {
    const saved: bigint = grid[i]!;
    grid[i] = grid[j]!;
    grid[j] = saved;
  }
}

const ZERO: Float64Array = new Float64Array(3);
