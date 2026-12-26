import type { ILoftSolid } from "./ILoftSolid";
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
  evaluatedHint: number,
  nearest: number,
  out: Float64Array,
  shared: Float64Array,
  stack: Int32Array,
  least: Float64Array,
  top: number,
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
      let hitOne: boolean = one < limit2 && one <= best;
      if (hitOne && slabs !== undefined) {
        const s: number = 5 * first;
        if (slabs[s] !== 0 || slabs[s + 1] !== 0 || slabs[s + 2] !== 0) {
          one = refineLoftBoxDistance(slabs, s, bounds, first, x, y, z, one, best);
          hitOne = one < limit2 && one <= best;
        }
      }
      let two: number = loftBoxDistance(bounds, second, x, y, z);
      let hitTwo: boolean = two < limit2 && two <= best;
      if (hitTwo && slabs !== undefined) {
        const s: number = 5 * second;
        if (slabs[s] !== 0 || slabs[s + 1] !== 0 || slabs[s + 2] !== 0) {
          two = refineLoftBoxDistance(slabs, s, bounds, second, x, y, z, two, best);
          hitTwo = two < limit2 && two <= best;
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
          const d: number = projectLoftTriangle(solid, triangleCoeffs, k, x, y, z, limit2, best, shared);
          if (d < limit2 && (d < best || (d === best && k < nearest))) {
            best = d;
            nearest = k;
            s1 = shared[1]!;
            s2 = shared[2]!;
          }
        }
      } else {
        for (let k: number = first; k < end; ++k) {
          if (k === evaluatedHint) continue;
          const d: number = measureLoftTriangle(solid, k, x, y, z, shared, limit2);
          if (d < limit2 && (d < best || (d === best && k < nearest))) {
            best = d;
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
      if (nodeDist < limit2 && nodeDist <= best) {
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
