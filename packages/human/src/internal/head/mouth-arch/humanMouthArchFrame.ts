import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IHumanMouthArch } from "../IHumanMouthArch";
import { HUMAN_MOUTH_PRIOR_ARCH_POWER } from "../mouth-prior/HUMAN_MOUTH_PRIOR_ARCH_POWER";
import { HUMAN_MOUTH_ARCH_BETA } from "./HUMAN_MOUTH_ARCH_BETA";
import type { IHumanMouthArchStep } from "./IHumanMouthArchStep";
import { humanMouthArchBeta } from "./humanMouthArchBeta";

/**
 * The place, tangent and normal of the curve parallel to an arch where the arch
 * itself has a lateral place.
 *
 * Derived: with `s` the share of the width and `q = 1/4 - s * s`, the arch
 * `c * q ** p` has the slope `-2 * c * p * s * q ** (p - 1)`. Both parts of the
 * tangent are multiplied by `q ** (1 - p)`, so it stays finite at the arch's end,
 * where it runs straight back.
 *
 * @param arch The arch.
 * @param lateral Lateral place on the arch itself, from the midline to its end.
 * @param inset Distance of the parallel curve inside the arch.
 */
export function humanMouthArchFrame(
  arch: IHumanMouthArch.IArch,
  lateral: number,
  inset: number,
): IHumanMouthArchStep {
  const s: number = lateral / arch.width;
  const across: number = AutoMovieGeometryMath.pow(
    Math.max(0, (0.5 + s) * (0.5 - s)),
    1 - HUMAN_MOUTH_PRIOR_ARCH_POWER,
  );
  const back: number = 2 * HUMAN_MOUTH_PRIOR_ARCH_POWER * s *
    (HUMAN_MOUTH_ARCH_BETA * arch.depth / arch.width);
  const length: number = AutoMovieGeometryMath.hypot(across, back);
  // An arch without depth is a straight line and has a tangent at its end too.
  const along: [number, number] = length > 0
    ? [across / length, 0 - back / length]
    : [1, 0];
  // The arch is convex toward the front, so outward is the tangent turned
  // toward the front and the side.
  const out: [number, number] = [0 - along[1], along[0]];
  return {
    lateral: lateral - inset * out[0],
    depth: humanMouthArchBeta(arch, lateral) - inset * out[1],
    along,
    out,
  };
}
