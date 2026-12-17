import { AutoMovieCorePhysics as Physics } from "@automovie/core";

import type { UnderwearPlane } from "./UnderwearPlane";

/**
 * Seek a feasible direction only where the relaxed one misses a plane.
 * For unit normals n, the shortest vector satisfying n·x ≥ 1 points
 * along the direction of maximum minimum cosine. A larger minimum
 * cosine would yield a shorter feasible vector by rescaling. Use the
 * existing Goldfarb–Idnani solver, then verify all planes independently.
 */
export function redirectUnderwear(
  missing: ReadonlySet<number>,
  visit: (emit: UnderwearPlane) => void,
  normals: Float64Array,
  lowest: Float64Array,
  distance: number,
  minimum: (i: number) => number,
): void {
  const constraints = new Map<number, Physics.ISolveXpbdDualActiveSetRow[]>();
  for (const i of missing) constraints.set(i, []);
  visit((i, x, y, z, length) => {
    const rows = constraints.get(i);
    if (rows)
      rows.push({ indices: [0, 1, 2], weights: [x / length, y / length, z / length], value: 1 });
  });
  for (const [i, inequalities] of constraints) {
    const solution = Physics.solveXpbdDualActiveSet({
      diagonal: [1, 1, 1],
      linear: [0, 0, 0],
      inequalities,
      equalities: [],
      prefer: [],
    });
    if (!solution) continue;
    const length: number = Math.hypot(...solution.primal);
    if (!(length > 0 && length * minimum(i) < distance)) continue;
    const x: number = solution.primal[0]! * distance / length;
    const y: number = solution.primal[1]! * distance / length;
    const z: number = solution.primal[2]! * distance / length;
    let gap: number = Infinity;
    for (const { weights } of inequalities)
      gap = Math.min(gap, weights[0]! * x + weights[1]! * y + weights[2]! * z);
    if (!(gap > minimum(i))) continue;
    normals[i] = x;
    normals[i + 1] = y;
    normals[i + 2] = z;
    lowest[i / 3] = gap / distance;
  }
}
