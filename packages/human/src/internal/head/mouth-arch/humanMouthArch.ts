import type { IAutoMovieHumanMouthPrior } from "@automovie/interface";

import type { IHumanMouthArch } from "../IHumanMouthArch";
import { HUMAN_MOUTH_ARCH_BETA } from "./HUMAN_MOUTH_ARCH_BETA";
import type { IHumanMouthArchStep } from "./IHumanMouthArchStep";
import { humanMouthArchShape } from "./humanMouthArchShape";
import { humanMouthArchWalk } from "./humanMouthArchWalk";

/**
 * The upper arch through the contact points: its half length is the
 * quadrant's arch perimeter, the sum of its crown widths, and its first
 * molars' mesiobuccal cusps, a quarter of the molar past its mesial contact
 * and a quarter of its depth outside the curve, stand their own
 * distance apart. Two conditions fix width and depth. For a fixed depth/width
 * ratio every sampled chord scales with width, so its unit-width length fixes
 * width directly. Bisection retains the original ratio interval, up to 60
 * iterations and 2000-chord cusp walk.
 *
 * @param teeth One quadrant's crowns from the central incisor back.
 * @param intermolar Distance between the first molars' mesiobuccal cusps, mm.
 * @returns The arch.
 */
export function humanMouthArch(
  teeth: readonly IAutoMovieHumanMouthPrior.ITooth[],
  intermolar: number,
): IHumanMouthArch.IArch {
  const total: number = teeth.reduce(
    (s: number, t: IAutoMovieHumanMouthPrior.ITooth): number => s + t.width,
    0,
  );
  // Without a molar the last tooth takes its part.
  const found: number = teeth.findIndex(({ kind }): boolean => kind === "molar");
  const molar: number = found < 0 ? teeth.length - 1 : found;
  const cusp: number =
    teeth
      .slice(0, molar)
      .reduce(
        (s: number, t: IAutoMovieHumanMouthPrior.ITooth): number =>
          s + t.width,
        0,
      ) +
    teeth[molar]!.width / 4;
  const buccal: number = teeth[molar]!.depth / 4;
  // The unit-width lateral samples do not move during the ratio solve.
  // Keep the depth multiplication before the shape factor for exact parity.
  const steps: number = 2000;
  const shape: Float64Array = new Float64Array(steps + 1);
  for (let i: number = 0; i <= steps; i++)
    shape[i] = humanMouthArchShape(0.5 * (i / steps));

  function sized(ratio: number): IHumanMouthArch.IArch {
    // Chord lengths are positively homogeneous in width. Keep the former
    // solve's bounds, including saturation, without remeasuring 60 scales.
    const w: number = Math.min(
      4 * total,
      Math.max(1, total / halfLength(shape, ratio)),
    );
    return { width: w, depth: ratio * w };
  }
  let lo: number = 0.1;
  let hi: number = 2;
  for (let k: number = 0; k < 60; k++) {
    const r: number = (lo + hi) / 2;
    // Adjacent floating-point bounds have no further midpoint to test.
    if (r === lo || r === hi) return sized(r);

    // A deeper arch for the same length is narrower at the molars.
    const step: IHumanMouthArchStep = humanMouthArchWalk(
      sized(r),
      [cusp],
      0,
      shape,
    )[0]!;
    if (
      (step.lateral +
      buccal * step.out[0]) * 2 >
      intermolar
    )
      lo = r;
    else hi = r;
  }
  return sized((lo + hi) / 2);
}

/** Arc length of one side at unit width. */
function halfLength(shape: Float64Array, ratio: number): number {
  const steps: number = shape.length - 1;
  const scale: number = HUMAN_MOUTH_ARCH_BETA * ratio;
  let travelled: number = 0;
  let previousLateral: number = 0;
  let previousDepth: number = scale * shape[0]!;
  for (let i: number = 1; i <= steps; i++) {
    const lateral: number = 0.5 * (i / steps);
    const depth: number = scale * shape[i]!;
    travelled += Math.hypot(lateral - previousLateral, depth - previousDepth);
    previousLateral = lateral;
    previousDepth = depth;
  }
  return travelled;
}
