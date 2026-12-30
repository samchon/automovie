import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { roundMotionKeyFraction } from "../exact-polynomials/motionKeyFraction/roundMotionKeyFraction";
import { closestPackedSegments } from "../segment-geometry/closestPackedSegments";
import { closestPointOnTriangle } from "../triangle-geometry/closestPointOnTriangle";
import type { IMeshGapWitness } from "./IMeshGapWitness";
import { exactMeshGap } from "./exactMeshGap";

// The segment and face solves form fourth-degree products. Leave room for
// differences of adjacent inputs and three-term sums before taking products.
const MIN_COORDINATE: number = powerOfTwo(-190);
const MAX_COORDINATE: number = powerOfTwo(240);

/**
 * Squared distance between two non-crossing triangles, optionally recording
 * the winning feature and shares in `witness` in edge-pair then vertex-face
 * tie order. Deduplicates collapsed single-point triangles from 9+6 checks to
 * 3+1 in the packed path. Extreme coordinates use the original input grid.
 */
export function measureTrianglePairGap(
  a: Float64Array,
  b: Float64Array,
  scratch: Float64Array,
  witness?: IMeshGapWitness,
): number {
  for (let i: number = 0; i < 9; ++i) {
    const x: number = Math.abs(a[i]!);
    const y: number = Math.abs(b[i]!);
    if (
      x > MAX_COORDINATE || y > MAX_COORDINATE ||
      (x > 0 && x < MIN_COORDINATE) || (y > 0 && y < MIN_COORDINATE)
    ) {
      const gap = exactMeshGap(a, b, 0, 0, witness !== undefined, true);
      if (witness) gap.writeFeature(witness);
      return roundMotionKeyFraction({
        numerator: gap.squared,
        denominator: gap.denominator * gap.denominator,
      });
    }
  }
  const aIsPoint: boolean =
    a[0] === a[3] &&
    a[1] === a[4] &&
    a[2] === a[5] &&
    a[0] === a[6] &&
    a[1] === a[7] &&
    a[2] === a[8];
  let least: number = Infinity;
  if (aIsPoint) {
    for (let k: number = 0; k < 9; k += 3) {
      const l: number = k === 6 ? 0 : k + 3;
      const d2: number = closestPackedSegments(a, 0, 3, b, k, l, scratch);
      if (d2 < least) {
        least = d2;
        if (witness !== undefined) {
          witness.kind = 0;
          witness.i = 0;
          witness.j = 3;
          witness.k = k;
          witness.l = l;
          witness.s0 = scratch[0]!;
          witness.s1 = scratch[1]!;
          witness.s2 = 0;
        }
        if (least === 0) return 0;
      }
    }
    const da: number = closestPointOnTriangle(
      a[0]!,
      a[1]!,
      a[2]!,
      b[0]!,
      b[1]!,
      b[2]!,
      b[3]!,
      b[4]!,
      b[5]!,
      b[6]!,
      b[7]!,
      b[8]!,
      scratch,
    );
    if (da < least) {
      least = da;
      if (witness !== undefined) {
        witness.kind = 1;
        witness.i = 0;
        witness.j = 0;
        witness.k = 0;
        witness.l = 0;
        witness.s0 = scratch[0]!;
        witness.s1 = scratch[1]!;
        witness.s2 = scratch[2]!;
      }
    }
    return least;
  }

  for (let i: number = 0; i < 9; i += 3) {
    const j: number = i === 6 ? 0 : i + 3;
    for (let k: number = 0; k < 9; k += 3) {
      const l: number = k === 6 ? 0 : k + 3;
      const d2: number = closestPackedSegments(a, i, j, b, k, l, scratch);
      if (d2 < least) {
        least = d2;
        if (witness !== undefined) {
          witness.kind = 0;
          witness.i = i;
          witness.j = j;
          witness.k = k;
          witness.l = l;
          witness.s0 = scratch[0]!;
          witness.s1 = scratch[1]!;
          witness.s2 = 0;
        }
        if (least === 0) return 0;
      }
    }
  }
  for (let corner: number = 0; corner < 9; corner += 3) {
    const da: number = closestPointOnTriangle(
      a[corner]!,
      a[corner + 1]!,
      a[corner + 2]!,
      b[0]!,
      b[1]!,
      b[2]!,
      b[3]!,
      b[4]!,
      b[5]!,
      b[6]!,
      b[7]!,
      b[8]!,
      scratch,
    );
    if (da < least) {
      least = da;
      if (witness !== undefined) {
        witness.kind = 1;
        witness.i = corner;
        witness.j = 0;
        witness.k = 0;
        witness.l = 0;
        witness.s0 = scratch[0]!;
        witness.s1 = scratch[1]!;
        witness.s2 = scratch[2]!;
      }
      if (least === 0) return 0;
    }
    const db: number = closestPointOnTriangle(
      b[corner]!,
      b[corner + 1]!,
      b[corner + 2]!,
      a[0]!,
      a[1]!,
      a[2]!,
      a[3]!,
      a[4]!,
      a[5]!,
      a[6]!,
      a[7]!,
      a[8]!,
      scratch,
    );
    if (db < least) {
      least = db;
      if (witness !== undefined) {
        witness.kind = 2;
        witness.i = corner;
        witness.j = 0;
        witness.k = 0;
        witness.l = 0;
        witness.s0 = scratch[0]!;
        witness.s1 = scratch[1]!;
        witness.s2 = scratch[2]!;
      }
      if (least === 0) return 0;
    }
  }
  return least;
}
