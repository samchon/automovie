import type { ILoftExactWitness } from "./ILoftExactWitness";
import type { ILoftSolid } from "./ILoftSolid";
import { compareLoftWitness } from "./compareLoftWitness";
import { measureLoftTriangle } from "./measureLoftTriangle";
import { projectLoftTriangle } from "./projectLoftTriangle";
import { refineLoftBoxDistance } from "./refineLoftBoxDistance";

/**
 * Continue an admitted nearest search from one subtree and any deferred sibling.
 *
 * The first three slots hold the incumbent distance squared and shares.
 * The caller already checked the hint and both starting boxes.
 */
export function searchLoftSubtree(
  solid: ILoftSolid,
  node: number,
  x: number,
  y: number,
  z: number,
  limit2: number,
  reach: number,
  evaluatedHint: number,
  nearest: number,
  out: Float64Array,
  shared: Float64Array,
  stack: Int32Array | number[],
  least: Float64Array | number[],
  top: number,
  ceiling: number,
  winners: (ILoftExactWitness | undefined)[],
  lane: number,
  vertices: Pick<ILoftSolid, "positions" | "triangles"> = solid,
): number {
  const { bounds, nodes, triangleCoeffs, nodeSlabs: slabs } = solid;
  let best: number = out[0]!;
  let s1: number = out[1]!;
  let s2: number = out[2]!;
  for (;;) {
    const first: number = nodes[2 * node]!;
    const second: number = nodes[2 * node + 1]!;
    if (second > 0) {
      const k1: number = 6 * first;
      const lx1: number = bounds[k1]!;
      const hx1: number = bounds[k1 + 3]!;
      const dx1: number = x < lx1 ? lx1 - x : x > hx1 ? x - hx1 : 0;
      const ly1: number = bounds[k1 + 1]!;
      const hy1: number = bounds[k1 + 4]!;
      const dy1: number = y < ly1 ? ly1 - y : y > hy1 ? y - hy1 : 0;
      const lz1: number = bounds[k1 + 2]!;
      const hz1: number = bounds[k1 + 5]!;
      const dz1: number = z < lz1 ? lz1 - z : z > hz1 ? z - hz1 : 0;
      let one: number = dx1 * dx1 + dy1 * dy1 + dz1 * dz1;
      let hitOne: boolean = one <= ceiling;
      if (hitOne && slabs !== undefined) {
        const s: number = 5 * first;
        const ux: number = slabs[s]!;
        const uy: number = slabs[s + 1]!;
        const uz: number = slabs[s + 2]!;
        if (ux !== 0 || uy !== 0 || uz !== 0) {
          const dot: number = ux * x + uy * y + uz * z;
          const lo: number = slabs[s + 3]!;
          const raw: number = dot < lo ? lo - dot : dot - slabs[s + 4]!;
          if (raw > 0 && raw * raw > one) {
            one =
              refineLoftBoxDistance(slabs, s, bounds, first, x, y, z, one, ceiling);
            hitOne = one <= ceiling;
          }
        }
      }
      const k2: number = 6 * second;
      const lx2: number = bounds[k2]!;
      const hx2: number = bounds[k2 + 3]!;
      const dx2: number = x < lx2 ? lx2 - x : x > hx2 ? x - hx2 : 0;
      const ly2: number = bounds[k2 + 1]!;
      const hy2: number = bounds[k2 + 4]!;
      const dy2: number = y < ly2 ? ly2 - y : y > hy2 ? y - hy2 : 0;
      const lz2: number = bounds[k2 + 2]!;
      const hz2: number = bounds[k2 + 5]!;
      const dz2: number = z < lz2 ? lz2 - z : z > hz2 ? z - hz2 : 0;
      let two: number = dx2 * dx2 + dy2 * dy2 + dz2 * dz2;
      let hitTwo: boolean = two <= ceiling;
      if (hitTwo && slabs !== undefined) {
        const s: number = 5 * second;
        const ux: number = slabs[s]!;
        const uy: number = slabs[s + 1]!;
        const uz: number = slabs[s + 2]!;
        if (ux !== 0 || uy !== 0 || uz !== 0) {
          const dot: number = ux * x + uy * y + uz * z;
          const lo: number = slabs[s + 3]!;
          const raw: number = dot < lo ? lo - dot : dot - slabs[s + 4]!;
          if (raw > 0 && raw * raw > two) {
            two =
              refineLoftBoxDistance(slabs, s, bounds, second, x, y, z, two, ceiling);
            hitTwo = two <= ceiling;
          }
        }
      }
      if (hitOne && hitTwo) {
        // Descend directly into the closer child and defer only the farther one.
        if (one < two) {
          stack[top] = second;
          least[top++] = two;
          node = first;
          continue;
        }
        stack[top] = first;
        least[top++] = one;
        node = second;
        continue;
      }
      if (hitOne) {
        node = first;
        continue;
      }
      if (hitTwo) {
        node = second;
        continue;
      }
    } else {
      const end: number = first - second;
      if (triangleCoeffs !== undefined) {
        for (let k: number = first; k < end; ++k) {
          if (k === evaluatedHint) continue;
          const d: number = projectLoftTriangle(
            solid,
            triangleCoeffs,
            k,
            x,
            y,
            z,
            limit2,
            ceiling,
            shared,
          );
          if (
            d < Infinity &&
            compareLoftWitness(
              vertices,
              k,
              x,
              y,
              z,
              reach,
              d,
              best,
              ceiling,
              nearest,
              s1,
              s2,
              shared,
              winners,
              lane,
            )
          ) {
            best = d;
            ceiling =
              best + (8 * Number.EPSILON * best +
              8 * Number.MIN_VALUE) + shared[0]!;
            nearest = k;
            s1 = shared[1]!;
            s2 = shared[2]!;
          }
        }
      } else {
        for (let k: number = first; k < end; ++k) {
          if (k === evaluatedHint) continue;
          const d: number = measureLoftTriangle(
            solid,
            k,
            x,
            y,
            z,
            shared,
            limit2,
          );
          if (
            d < Infinity &&
            compareLoftWitness(
              vertices,
              k,
              x,
              y,
              z,
              reach,
              d,
              best,
              ceiling,
              nearest,
              s1,
              s2,
              shared,
              winners,
              lane,
            )
          ) {
            best = d;
            ceiling =
              best + (8 * Number.EPSILON * best +
              8 * Number.MIN_VALUE) + shared[0]!;
            nearest = k;
            s1 = shared[1]!;
            s2 = shared[2]!;
          }
        }
      }
    }
    let popped: boolean = false;
    while (top > 0) {
      const nodeDist: number = least[--top]!;
      if (nodeDist <= ceiling) {
        node = stack[top]!;
        popped = true;
        break;
      }
    }
    if (!popped) break;
  }
  out[0] = best;
  out[1] = s1;
  out[2] = s2;
  return nearest;
}
