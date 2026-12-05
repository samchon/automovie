import type { IWalkLegLegs } from "./IWalkLegLegs";
import { WALK_LEG_COINCIDENT } from "./WALK_LEG_COINCIDENT";

/**
 * Prepare the fixed lengths of a knee's thigh-to-reach angle.
 * Parameter body: The unchanged measured thigh/shank geometry, metres.
 * Returns: The same cosine-law angle in radians for every actual hip-to-ankle
 * reach in metres.
 */
export function prepareWalkLegBehind(
  body: IWalkLegLegs,
): (reach: number) => number {
  const a: number = body.measure.thigh;
  const b: number = body.measure.shank;
  const aa: number = a ** 2;
  const bb: number = b ** 2;
  const span: number = a + b;
  const twice: number = 2 * a;
  return (reach: number): number => {
    const d: number = Math.min(reach, span);

    // A hip on its ankle leaves the angle undefined; the denominator is held
    // off zero (`COINCIDENT`) and the clamp then reads such a leg folded.
    return Math.acos(
      Math.min(
        1,
        Math.max(
          -1,
          (aa + d ** 2 - bb) / (twice * Math.max(d, WALK_LEG_COINCIDENT)),
        ),
      ),
    );
  };
}
