import type { IAutoMovieHumanMouthArch } from "@automovie/interface";

import type { IHumanMouthArchStep } from "./IHumanMouthArchStep";
import { humanMouthArchBeta } from "./humanMouthArchBeta";

/**
 * Places at nondecreasing distances from the midline along the curve parallel to an
 * arch, inset toward its inside; the arch's own curve for no inset. Walked in
 * fine chords, since the beta arch has no closed arc length. A length past
 * the curve's end continues along its end tangent, as an inset curve, shorter
 * than the arch, needs for a jaw whose widths fill the arch.
 */
export function humanMouthArchWalk(
  a: IAutoMovieHumanMouthArch.IArch,
  lengths: readonly number[],
  inset: number = 0,
): IHumanMouthArchStep[] {
  const steps: number = 2000;
  const half: number = a.width / 2;
  // The tangent by central differences, the arch mirrored across the
  // midline, so the midline's is lateral and an inset keeps it there.
  function at(lateral: number): IHumanMouthArchStep {
    const h: number = half / steps;
    const l0: number = lateral - h;
    const l1: number = Math.min(half, lateral + h);
    const dl: number = l1 - l0;
    const dd: number = humanMouthArchBeta(a, l1) - humanMouthArchBeta(a, Math.abs(l0));
    const n: number = Math.hypot(dl, dd) || 1;
    const along: [number, number] = [dl / n, dd / n];

    // The arch is convex toward the front, so outward is the tangent turned
    // toward the front and the side.
    const out: [number, number] = [-along[1], along[0]];
    return {
      lateral: lateral - inset * out[0],
      depth: humanMouthArchBeta(a, lateral) - inset * out[1],
      along,
      out,
    };
  }
  const result: IHumanMouthArchStep[] = [];
  if (!lengths.length) return result;
  let travelled: number = 0;
  const start: IHumanMouthArchStep | undefined = inset === 0 ? undefined : at(0);
  let previousLateral: number = start?.lateral ?? 0;
  let previousDepth: number = start?.depth ?? humanMouthArchBeta(a, 0);
  for (let i: number = 1; i <= steps; i++) {
    // Only inset chord positions depend on the tangent. For the centreline
    // the final chord of each requested distance is the only one needing it.
    const x: number = (half * i) / steps;
    const point: IHumanMouthArchStep | undefined = inset === 0 ? undefined : at(x);
    const dl: number = (point?.lateral ?? x) - previousLateral;
    const depth: number = point?.depth ?? humanMouthArchBeta(a, x);
    const dd: number = depth - previousDepth;
    const d: number = Math.hypot(dl, dd);
    const next: number = travelled + d;
    if (next >= lengths[result.length]! || i === steps) {
      const frame: IHumanMouthArchStep = point ?? at(x);
      do {
        // Extrapolate along the last chord beyond the end of the arch.
        const f: number = d > 0 ? (lengths[result.length]! - travelled) / d : 0;
        result.push({
          lateral: previousLateral + f * dl,
          depth: previousDepth + f * dd,
          along: [...frame.along],
          out: [...frame.out],
        });
        if (result.length === lengths.length) return result;
      } while (next >= lengths[result.length]! || i === steps);
    }
    travelled = next;
    previousLateral = point?.lateral ?? x;
    previousDepth = depth;
  }
  throw new Error("Unreachable arch walk");
}
