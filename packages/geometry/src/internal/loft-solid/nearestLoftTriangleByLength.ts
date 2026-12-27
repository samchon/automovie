import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { ILoftExactWitness } from "./ILoftExactWitness";
import type { ILoftSolid } from "./ILoftSolid";
import { compareLoftWitness } from "./compareLoftWitness";
import { loftBoxInReach } from "./loftBoxInReach";
import { measureLoftTriangle } from "./measureLoftTriangle";

/**
 * Compare lengths directly when a squared reach or residual loses range.
 *
 * A zero box square cannot distinguish a root miss, an interior point
 * and an exact surface hit. Keep the strict bound until the last comparison.
 */
export function nearestLoftTriangleByLength(
  solid: ILoftSolid,
  root: number,
  hint: number,
  x: number,
  y: number,
  z: number,
  reach: number,
  out: Float64Array,
): number {
  const { nodes, bounds } = solid;
  if (
    reach < Infinity &&
    !loftBoxInReach(bounds, 0, x, y, z, reach, reach, distance(0))
  )
    return -2;
  let best: number = reach;
  let ceiling: number = best +
    (8 * Number.EPSILON * best +
    8 * Number.MIN_VALUE);
  let nearest: number = -1;
  const winners: (ILoftExactWitness | undefined)[] = [];
  let s1: number = 0;
  let s2: number = 0;
  if (hint >= 0) project(hint);
  visit(root);
  out[0] = best * best;
  out[1] = s1;
  out[2] = s2;
  return nearest;

  function distance(node: number): number {
    const i: number = 6 * node;
    return hypotBinary64(
      Math.max(0, bounds[i]! - x, x - bounds[i + 3]!),
      Math.max(0, bounds[i + 1]! - y, y - bounds[i + 4]!),
      Math.max(0, bounds[i + 2]! - z, z - bounds[i + 5]!),
    );
  }

  function project(k: number): void {
    const d: number = measureLoftTriangle(solid, k, x, y, z, out, reach, true);
    if (
      compareLoftWitness(
        solid,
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
        out,
        winners,
        0,
      )
    ) {
      best = d;
      ceiling =
        best + (8 * Number.EPSILON * best +
        8 * Number.MIN_VALUE) + out[0]!;
      nearest = k;
      s1 = out[1]!;
      s2 = out[2]!;
    }
  }

  function visit(node: number): void {
    if (node !== 0 && distance(node) > ceiling) return;
    const first: number = nodes[2 * node]!;
    const second: number = nodes[2 * node + 1]!;
    if (second > 0) {
      visit(first);
      visit(second);
    } else {
      for (let k: number = first; k < first - second; ++k)
        if (k !== hint) project(k);
    }
  }
}
