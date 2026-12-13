import type { IAutoMovieHumanMouthArch } from "@automovie/interface";

import type { IHumanMouthArchStep } from "./IHumanMouthArchStep";
import { humanMouthArchBeta } from "./humanMouthArchBeta";

/**
 * The place an arc length from the midline along the curve parallel to an
 * arch, inset toward its inside; the arch's own curve for no inset. Walked in
 * fine chords, since the beta arch has no closed arc length. A length past
 * the curve's end continues along its end tangent, as an inset curve, shorter
 * than the arch, needs for a jaw whose widths fill the arch.
 */
export function humanMouthArchWalk(
  a: IAutoMovieHumanMouthArch.IArch,
  length: number,
  inset: number = 0,
): IHumanMouthArchStep {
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
  let travelled: number = 0;
  let previous: IHumanMouthArchStep = at(0);
  for (let i: number = 1; i <= steps; i++) {
    const point: IHumanMouthArchStep = at((half * i) / steps);
    const d: number = Math.hypot(
      point.lateral - previous.lateral,
      point.depth - previous.depth,
    );
    if (travelled + d >= length || i === steps) {
      // Past the arch's end the walk continues along its last chord.
      const f: number = d > 0 ? (length - travelled) / d : 0;
      return {
        lateral: previous.lateral + f * (point.lateral - previous.lateral),
        depth: previous.depth + f * (point.depth - previous.depth),
        along: point.along,
        out: point.out,
      };
    }
    travelled += d;
    previous = point;
  }
  throw new Error("Unreachable arch walk");
}
