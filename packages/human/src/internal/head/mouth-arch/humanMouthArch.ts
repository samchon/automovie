import type {
  IAutoMovieHumanMouthArch,
  IAutoMovieHumanMouthPrior,
} from "@automovie/interface";

import { HUMAN_MOUTH_PRIOR_INTERMOLAR } from "../mouth-prior/HUMAN_MOUTH_PRIOR_INTERMOLAR";
import type { IHumanMouthArchStep } from "./IHumanMouthArchStep";
import { humanMouthArchBeta } from "./humanMouthArchBeta";
import { humanMouthArchWalk } from "./humanMouthArchWalk";

/**
 * The upper arch through the contact points: its half length is the
 * quadrant's arch perimeter, the sum of its crown widths, and its first
 * molars' mesiobuccal cusps, a quarter of the molar past its mesial contact
 * and a quarter of its depth outside the curve, stand the adult intermolar
 * width apart. Two conditions fix width and depth. For a fixed depth/width
 * ratio every sampled chord scales with width, so its unit-width length fixes
 * width directly. Bisection retains the original ratio interval, 60
 * iterations and 2000-chord cusp walk.
 *
 * @param teeth One quadrant's crowns from the central incisor back.
 * @returns The arch.
 */
export function humanMouthArch(
  teeth: readonly IAutoMovieHumanMouthPrior.ITooth[],
): IAutoMovieHumanMouthArch.IArch {
  const total: number = teeth.reduce(
    (s: number, t: IAutoMovieHumanMouthPrior.ITooth): number => s + t.width,
    0,
  );
  const cusp: number =
    teeth
      .slice(0, 5)
      .reduce(
        (s: number, t: IAutoMovieHumanMouthPrior.ITooth): number =>
          s + t.width,
        0,
      ) +
    teeth[5]!.width / 4;
  const buccal: number = teeth[5]!.depth / 4;
  function sized(ratio: number): IAutoMovieHumanMouthArch.IArch {
    // Chord lengths are positively homogeneous in width. Keep the former
    // solve's bounds, including saturation, without remeasuring 60 scales.
    const w: number = Math.min(
      4 * total,
      Math.max(1, total / halfLength({ width: 1, depth: ratio })),
    );
    return { width: w, depth: ratio * w };
  }
  let lo: number = 0.1;
  let hi: number = 2;
  for (let k: number = 0; k < 60; k++) {
    const r: number = (lo + hi) / 2;

    // A deeper arch for the same length is narrower at the molars.
    const step: IHumanMouthArchStep = humanMouthArchWalk(sized(r), cusp);
    if ((step.lateral + buccal * step.out[0]) * 2 > HUMAN_MOUTH_PRIOR_INTERMOLAR) lo = r;
    else hi = r;
  }
  return sized((lo + hi) / 2);
}

/**
 * Half arc length of an arch, mm, walked in 2000 chords.
 */
function halfLength(a: IAutoMovieHumanMouthArch.IArch): number {
  let travelled: number = 0;
  let previous: [number, number] = [0, humanMouthArchBeta(a, 0)];
  const steps: number = 2000;
  for (let i: number = 1; i <= steps; i++) {
    const lateral: number = (a.width / 2) * (i / steps);
    const point: [number, number] = [lateral, humanMouthArchBeta(a, lateral)];
    travelled += Math.hypot(point[0] - previous[0], point[1] - previous[1]);
    previous = point;
  }
  return travelled;
}
