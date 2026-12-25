import type { IAutoMovieSubdivisionRing } from "@automovie/interface";

import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import type { ISmoothLimitResult } from "./ISmoothLimitResult";
import { limitSubdivisionRingCross } from "./limitSubdivisionRingCross";
import { limitSubdivisionRingPoint } from "./limitSubdivisionRingPoint";

/*
 * The smooth limit position and an unnormalized normal of a ring, by the masks
 * of Halstead, Kass and DeRose (1993).
 */
export function smoothLimit(
  ring: IAutoMovieSubdivisionRing,
): ISmoothLimitResult {
  const n: number = ring.sharpness.length;
  const square: number = n * n;
  const denominator: number = n * (n + 5);
  const position: number[] = ring.centre.map((x: number): number => square * x);
  const along: number[] = [0, 0, 0];
  const across: number[] = [0, 0, 0];
  const theta: number = (2 * Math.PI) / n;
  const cosTheta: number = cosBinary64(theta);
  const scale: number =
    1 + cosTheta + cosBinary64(theta / 2) * Math.sqrt(2 * (9 + cosTheta));
  let cosine: number = 1;
  let sine: number = 0;
  for (let i: number = 0; i < n; ++i) {
    const e: number[] = limitSubdivisionRingPoint(ring.edges, i);
    const d: number[] = limitSubdivisionRingPoint(ring.diagonals, i);
    const next: number = theta * (i + 1);
    const nextCosine: number = cosBinary64(next);
    const nextSine: number = sinBinary64(next);
    const edgeAlong: number = scale * cosine;
    const edgeAcross: number = scale * sine;
    const faceAlong: number = cosine + nextCosine;
    const faceAcross: number = sine + nextSine;
    for (let axis: number = 0; axis < 3; ++axis) {
      position[axis]! += 4 * e[axis]! + d[axis]!;
      along[axis]! += edgeAlong * e[axis]! + faceAlong * d[axis]!;
      across[axis]! += edgeAcross * e[axis]! + faceAcross * d[axis]!;
    }
    cosine = nextCosine;
    sine = nextSine;
  }
  return {
    position: position.map((x: number): number => x / denominator),
    normal: limitSubdivisionRingCross(along, across),
  };
}
