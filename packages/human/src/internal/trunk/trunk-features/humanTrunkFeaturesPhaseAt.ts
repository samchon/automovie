import { AutoMovieGeometrySplineCurve } from "@automovie/geometry";
import type { IAutoMovieHumanTrunkQuadrant } from "@automovie/interface";

import { HUMAN_TRUNK_GUIDES_KNOT } from "../trunk-guides/HUMAN_TRUNK_GUIDES_KNOT";
import { HUMAN_TRUNK_QUADRANT_ORDER } from "../trunk-quadrant/HUMAN_TRUNK_QUADRANT_ORDER";
import { humanTrunkQuadrantPhase } from "../trunk-quadrant/humanTrunkQuadrantPhase";

/**
 * The phase of a side's section at a lateral place: the bisection of the
 * section's spline over the quadrant's phases.
 *
 * @param controls The section's controls.
 * @param side The quadrant.
 * @param z Lateral place, mm.
 * @returns The phase, radians.
 */
export function humanTrunkFeaturesPhaseAt(
  controls: readonly number[],
  side: IAutoMovieHumanTrunkQuadrant.Side,
  z: number,
): number {
  const widest: number = humanTrunkQuadrantPhase(
    HUMAN_TRUNK_GUIDES_KNOT.midAxillary,
  );
  let lo: number = side === "front" ? 0 : widest;
  let hi: number = side === "front" ? widest : Math.PI;

  for (let k: number = 0; k < 40; k++) {
    const mid: number = (lo + hi) / 2;
    const zm: number = AutoMovieGeometrySplineCurve.evaluate(
      controls,
      HUMAN_TRUNK_QUADRANT_ORDER,
      mid,
    )[1];

    // Lateral place rises with phase on the front and falls with it on the back.
    if (zm < z === (side === "front")) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}
