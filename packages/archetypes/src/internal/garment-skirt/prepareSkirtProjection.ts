import { AutoMovieCorePhysics as Physics } from "@automovie/core";

import type { ISkirtContactGroup as IGroup } from "./ISkirtContactGroup";
import type { ISkirtContactRow as IRow } from "./ISkirtContactRow";
import type { ISkirtPlane } from "./ISkirtPlane";

/**
 * Project the trial onto barycentric contact inequalities. Two rows
 * interact only through a common free corner. Start from the violations,
 * solve their connected components and add any newly violated rows.
 * The solution of a subset is optimal for the full problem once feasible.
 */
export function prepareSkirtProjection(
  count: number,
  columns: number,
  planes: readonly ISkirtPlane[],
  margin: number,
  guard: number,
  inverse: Float64Array,
  travel: number = 0,
): (next: Float64Array, verify?: Float64Array) => boolean | null {
  const base: Float64Array = new Float64Array(3 * count);
  const rows: IRow[] = planes.map((plane) => ({
    plane, terms: plane.corners.map((v, k) => ({ i: v * 3, weight: plane.weights![k]! }))
      .filter(({ weight }) => weight !== 0),
  }));
  // A prescribed material point has no degree of freedom in this solve.
  // Its position must already be feasible. Its load belongs to the band.
  const free: IRow[] = rows.filter((row) => row.terms.some(({ i }) => i >= 3 * columns));
  const fixed: IRow[] = rows.filter((row) => row.terms.every(({ i }) => i < 3 * columns));
  function slack({ plane, terms }: IRow, q: Float64Array): number {
    const { x, y, z, offset } = plane;
    let value: number = -offset - margin;
    for (const { i, weight } of terms) value += weight * (x*q[i]! + y*q[i+1]! + z*q[i+2]!);
    return value;
  }
  // Verlet neighbor list for fixed barycentric stencils. If no coordinate
  // moves more than r, the slack can decrease by at most r ||A||_1.
  // Rebuild on crossing that bound, including any correction made by
  // another contact. This is independent of the order of trial poses.
  let anchor: Float64Array | undefined;
  let near: IRow[] = free;
  function candidates(q: Float64Array): IRow[] {
    if (!(travel > 0)) return free;
    if (anchor && q.every((value, i) => Math.abs(value - anchor![i]!) <= travel)) return near;
    anchor ??= new Float64Array(q.length);
    anchor.set(q);
    near = free.filter((row) => {
      const { x, y, z } = row.plane;
      let total: number = 0;
      for (const { weight } of row.terms) total += Math.abs(weight);
      return slack(row, q) <= travel * total * (Math.abs(x) + Math.abs(y) + Math.abs(z)) + guard;
    });
    return near;
  }
  function partition(active: Set<IRow>): Set<IGroup> {
    const components: Set<IGroup> = new Set();
    const labels: Map<number, IGroup> = new Map();
    for (const row of active) {
      const group: IGroup = { vertices: new Set(), rows: [row] };
      components.add(group);
      for (const { i } of row.terms) {
        if (i < 3 * columns) continue;
        const other: IGroup | undefined = labels.get(i);
        if (other && other !== group) {
          for (const j of other.vertices) {
            labels.set(j, group);
            group.vertices.add(j);
          }
          for (const link of other.rows) group.rows.push(link);
          components.delete(other);
        }
        labels.set(i, group);
        group.vertices.add(i);
      }
    }
    return components;
  }
  function solve(group: IGroup, next: Float64Array, verify?: Float64Array): boolean | null {
    // A coordinate absent from every normal has zero optimal displacement
    // under the diagonal metric. Leave these tangents out of the dense QP.
    const starts: Map<number, number> = new Map();
    const diagonal: number[] = [];
    const inequalities: Physics.ISolveXpbdDualActiveSetRow[] = group.rows.map((row: IRow): Physics.ISolveXpbdDualActiveSetRow => {
      const { x, y, z } = row.plane;
      const indices: number[] = [];
      const weights: number[] = [];
      const normal: number[] = [x, y, z];
      for (const { i, weight } of row.terms) {
        if (i < 3 * columns) continue;
        for (let k: number = 0; k < 3; ++k) {
          if (normal[k] === 0) continue;
          let j: number | undefined = starts.get(i+k);
          if (j === undefined) {
            j = diagonal.length;
            starts.set(i+k, j);
            diagonal.push(1 / inverse[i/3]!);
          }
          indices.push(j);
          weights.push(weight * normal[k]!);
        }
      }
      return { indices, weights, value: -slack(row, base) };
    });
    const result: Physics.ISolveXpbdDualActiveSetResult | null = Physics.solveXpbdDualActiveSet({
      diagonal, linear: new Array<number>(diagonal.length).fill(0), inequalities, equalities: [], prefer: [],
    });
    if (!result) return null;
    for (const [i, j] of starts) next[i]! += result.primal[j]!;
    return !verify || result.active.every((index) => Math.abs(slack(group.rows[index]!, verify)) <= guard);
  }
  return (next: Float64Array, verify?: Float64Array): boolean | null => {
    for (const row of fixed)
      if (slack(row, next) < -guard) return null;
    const active: Set<IRow> = new Set();
    let valid: boolean = true;
    for (;;) {
      const size: number = active.size;
      for (const row of candidates(next))
        if (slack(row, next) < -guard / 4) active.add(row);
      if (active.size === size) {
        if (guard > 0)
          for (const row of active)
            if (slack(row, next) < -guard) return null;
        return valid;
      }
      if (!size) base.set(next);
      else next.set(base);
      valid = true;
      for (const group of partition(active)) {
        const state: boolean | null = solve(group, next, verify);
        if (state === null) return null;
        if (!state) valid = false;
      }
    }
  };
}
