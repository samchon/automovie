import { AutoMovieCorePhysics as Physics } from "@automovie/core";

import type { ISkirtPlane } from "./ISkirtPlane";

/**
 * Project each free particle onto all its incident support half-spaces.
 * A single plane projection solves the convex problem whenever feasible.
 * At a crease solve the small coupled active set rather than counting an
 * earlier plane's push as a reaction after the particle has left it.
 */
export function prepareSkirtContact(
  count: number,
  columns: number,
  planes: readonly ISkirtPlane[],
  clearance: number,
  guard: number,
) {
  if (!planes.length) return undefined;
  const margin: number = clearance + guard;
  const incident: ISkirtPlane[][] = Array.from({ length: count }, () => []);
  for (const plane of planes)
    for (const v of plane.corners) if (v >= columns) incident[v]!.push(plane);
  const problems = incident.map(
    (group): Physics.ISolveXpbdDualActiveSetProblem => ({
      diagonal: [1, 1, 1],
      linear: [0, 0, 0],
      equalities: [],
      prefer: [],
      inequalities: group.map(({ x, y, z, offset }) => ({
        indices: [0, 1, 2],
        weights: [x, y, z],
        value: offset + margin,
      })),
    }),
  );
  function slack(plane: ISkirtPlane, p: Float64Array, i: number): number {
    return plane.x * p[i]! + plane.y * p[i + 1]! + plane.z * p[i + 2]! -
      plane.offset -
      margin;
  }
  return (next: Float64Array, verify?: Float64Array): boolean | null => {
    let active: boolean = true;
    for (let v: number = columns; v < count; ++v) {
      const i: number = 3 * v;
      const group: ISkirtPlane[] = incident[v]!;
      let move: number = 0;
      let first: ISkirtPlane | undefined;
      for (const plane of group) {
        const violation: number = -slack(plane, next, i);
        if (violation > move) {
          first = plane;
          move = violation;
        }
      }
      if (!first) continue;
      const x: number = next[i]!;
      const y: number = next[i + 1]!;
      const z: number = next[i + 2]!;
      next[i] = x + move * first.x;
      next[i + 1] = y + move * first.y;
      next[i + 2] = z + move * first.z;
      let feasible: boolean = true;
      for (const plane of group)
        if (slack(plane, next, i) < -guard / 2) feasible = false;
      if (feasible) {
        if (verify && Math.abs(slack(first, verify, i)) > guard) active = false;
        continue;
      }
      const problem = problems[v]!;
      problem.linear[0] = -x;
      problem.linear[1] = -y;
      problem.linear[2] = -z;
      const result = Physics.solveXpbdDualActiveSet(problem);
      if (!result) return null;
      problem.prefer = result.active;
      next.set(result.primal, i);
      if (verify)
        for (const j of result.active)
          if (Math.abs(slack(group[j]!, verify, i)) > guard) active = false;
    }
    return active;
  };
}
