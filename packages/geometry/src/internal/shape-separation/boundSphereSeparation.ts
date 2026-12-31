import type { IAutoMovieVector3 } from "@automovie/interface";

import { finiteBinary64Grid } from "../binary64/finiteBinary64Grid";
import { midpoint } from "../scalar-arithmetic/scalarArithmetic/midpoint";
import type { ISeparationGap } from "./ISeparationGap";
import type { ISeparationWorkspace } from "./ISeparationWorkspace";
import { roundSeparationGrid } from "./roundSeparationGrid";
import { sphereSeparationGrid } from "./sphereSeparationGrid";
import { upperSum } from "./upperSum";

/**
 * Enclose the distance of two placed centres less both radii.
 *
 * The broad phase needs only a lower bound. The solid query also needs
 * an upper bound for breaches and the nearest binary64 signed distance.
 *
 * @param placedA Packed translation and quaternion for each placement of A.
 * @param atA First coordinate of the placement of A. Likewise for B.
 * @param a Local centres, with A's first coordinate at i and B's at j in b.
 * @param radiusA Signed radius of A. Negate the inner radius for containment.
 * @param radiusB Signed radius of B, under the same convention.
 * @param broadDistance A rounded centre distance from the two quaternion
 *   turns for a lower bound only. Omit it to compute both endpoints.
 * @param witness Ten scratch numbers for the direction from A to B, a flag
 *   for distinct centres and both world surface points, A first.
 * @param centreA Local origin when a holds offsets from that origin, likewise for B.
 * @param within Write points only for gaps strictly below this limit.
 * @returns Exact comparison data for a full query with distinct bounds.
 */
export function boundSphereSeparation(
  placedA: Float64Array,
  atA: number,
  placedB: Float64Array,
  atB: number,
  a: Float64Array,
  i: number,
  b: Float64Array,
  j: number,
  radiusA: number,
  radiusB: number,
  out: ISeparationWorkspace["sphere"],
  broadDistance?: number,
  witness?: Float64Array,
  centreA?: Float64Array,
  centreB?: Float64Array,
  within: number = Infinity,
  turns?: Float64Array,
  secondTurns?: Float64Array,
  middle?: IAutoMovieVector3,
): ISeparationGap | undefined {
  const centred: boolean = centreA === undefined && centreB === undefined &&
    a[i] === 0 && a[i + 1] === 0 && a[i + 2] === 0 &&
    b[j] === 0 && b[j + 1] === 0 && b[j + 2] === 0;
  const dx: number = placedB[atB]! - placedA[atA]!;
  const dy: number = placedB[atB + 1]! - placedA[atA + 1]!;
  const dz: number = placedB[atB + 2]! - placedA[atA + 2]!;
  if (centred && (!middle || radiusA === radiusB) &&
    ((dx === 0 && dy === 0) || (dz === 0 && (dx === 0 || dy === 0)))) {
    const axis: number = dx !== 0 ? 0 : dy !== 0 ? 1 : 2;
    const x: number = placedA[atA + axis]!;
    const y: number = placedB[atB + axis]!;
    const high: number = Math.max(x, y);
    const low: number = Math.min(x, y);
    const distance: number = high - low;
    // FastTwoSum recovers the translation bit that a later subtraction
    // can expose, e.g. 1 + 2^-53 minus two eighths.
    if (distance < Infinity) {
      const shift: number = Math.abs(high) >= Math.abs(low)
        ? (high - distance) - low
        : high - (low + distance);
      const large: number = Math.max(radiusA, radiusB);
      const small: number = Math.min(radiusA, radiusB);
      const first: number = distance - large;
      const gap: number = first - small;
      // Signed radii can overflow the gap in either direction.
      if (gap > -Infinity && gap < Infinity) {
        const head: number = distance >= Math.abs(large)
          ? (distance - first) - large
          : distance - (large + first);
        const tail: number = Math.abs(first) >= Math.abs(small)
          ? (first - gap) - small
          : first - (small + gap);
        const lo: number = lowerSum(shift, lowerSum(head, tail));
        const hi: number = upperSum(shift, upperSum(head, tail));
        if (lo === hi || broadDistance !== undefined) {
          out.near = lowerSum(gap, lo);
          out.far = upperSum(gap, hi);
          if (broadDistance === undefined) out.distance = gap + lo;
          if (witness && out.near < within) {
            witness[0] = distance === 0 ? -1 : dx / distance;
            witness[1] = distance === 0 ? 0 : dy / distance;
            witness[2] = distance === 0 ? 0 : dz / distance;
            witness[3] = distance;
            for (let k: number = 0; k < 3; ++k) {
              witness[4 + k] = placedA[atA + k]! + radiusA * witness[k]!;
              witness[7 + k] = placedB[atB + k]! - radiusB * witness[k]!;
              if (middle)
                middle[k === 0 ? "x" : k === 1 ? "y" : "z"] =
                  midpoint(placedA[atA + k]!, placedB[atB + k]!);
            }
          }
          if (broadDistance !== undefined || out.near === out.far) return undefined;
          const parts: bigint[] = finiteBinary64Grid([1, gap, lo]);
          return {
            squared: 0n, radius: -parts[1]! - parts[2]!,
            scale: 1 - parts[0]!.toString(2).length, denominator: 1n,
          };
        }
      }
    }
  }

  if (broadDistance !== undefined && centreA === undefined && centreB === undefined) {
    // Each unit-quaternion turn has two cross products and three
    // additions per component. As in planeOffset, allow 16 eps times
    // the local one-norm per component. Double that for the vector
    // norm, then allow for both differences, their sum and the three
    // ulps of hypot. The absolute term covers gradual underflow.
    const scale: number = Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz)) +
      Math.abs(a[i]!) + Math.abs(a[i + 1]!) + Math.abs(a[i + 2]!) +
      Math.abs(b[j]!) + Math.abs(b[j + 1]!) + Math.abs(b[j + 2]!);
    // A difference or norm may overflow before the offsets cancel.
    if (scale < Infinity && broadDistance < Infinity) {
      const error: number = 64 * (Number.EPSILON * scale + Number.MIN_VALUE);
      const distance: number = Math.max(0, lowerSum(broadDistance, -error));
      out.near = lowerSum(lowerSum(distance, -radiusA), -radiusB);
      return undefined;
    }
  }

  const placed = sphereSeparationGrid(
    placedA, atA, placedB, atB, a, i, b, j, radiusA, radiusB, centred, centreA, centreB,
    undefined, undefined, undefined, turns, secondTurns,
  );
  roundSeparationGrid(placed, out, within, witness, middle);
  return out.near === out.far ? undefined : placed;
}

function lowerSum(a: number, b: number): number {
  const result: number = -upperSum(-a, -b);
  return result === 0 ? 0 : result;
}
