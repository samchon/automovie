import type { ILoftExactWitness } from "./ILoftExactWitness";
import type { ILoftSolid } from "./ILoftSolid";
import { compareLoftWitness } from "./compareLoftWitness";
import { loftBoxDistance } from "./loftBoxDistance";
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
  stack: Int32Array,
  least: Float64Array,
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
      let one: number = loftBoxDistance(bounds, first, x, y, z);
      let hitOne: boolean = one <= ceiling;
      if (hitOne && slabs !== undefined) {
        const s: number = 5 * first;
        if (slabs[s] !== 0 || slabs[s + 1] !== 0 || slabs[s + 2] !== 0) {
          one =
            refineLoftBoxDistance(slabs, s, bounds, first, x, y, z, one, ceiling);
          hitOne = one <= ceiling;
        }
      }
      let two: number = loftBoxDistance(bounds, second, x, y, z);
      let hitTwo: boolean = two <= ceiling;
      if (hitTwo && slabs !== undefined) {
        const s: number = 5 * second;
        if (slabs[s] !== 0 || slabs[s + 1] !== 0 || slabs[s + 2] !== 0) {
          two =
            refineLoftBoxDistance(slabs, s, bounds, second, x, y, z, two, ceiling);
          hitTwo = two <= ceiling;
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
