import {
  AutoMovieGeometryLoftRelief,
  AutoMovieGeometrySplineCurve,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanTrunkQuadrant,
  IAutoMovieHumanTrunkSection,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import { HUMAN_TRUNK_GUIDES_KNOT } from "../trunk-guides/HUMAN_TRUNK_GUIDES_KNOT";
import { HUMAN_TRUNK_QUADRANT_ORDER } from "../trunk-quadrant/HUMAN_TRUNK_QUADRANT_ORDER";
import { humanTrunkQuadrantPhase } from "../trunk-quadrant/humanTrunkQuadrantPhase";
import { humanTrunkRingControls } from "../trunk-ring/humanTrunkRingControls";

/** The skin point of a section at a lateral place, front (phases 0 to L) or back (L to S), reliefs included. */
export function humanTrunkPathsPoint(
  s: IAutoMovieHumanTrunkSection,
  reliefs: readonly IAutoMovieLoftRelief[],
  z: number,
  side: IAutoMovieHumanTrunkQuadrant.Side,
  controls: number[] = humanTrunkRingControls(s),
): AutoMovieVector3Tuple {
  const L: number = humanTrunkQuadrantPhase(
    HUMAN_TRUNK_GUIDES_KNOT.midAxillary,
  );
  const S: number = humanTrunkQuadrantPhase(
    HUMAN_TRUNK_GUIDES_KNOT.backMidline,
  );
  // Phase rises with z on the front and falls with it on the back.
  let lo: number = side === "front" ? 0 : L;
  let hi: number = side === "front" ? L : S;
  function zAt(t: number): number {
    return AutoMovieGeometrySplineCurve.evaluate(
      controls,
      HUMAN_TRUNK_QUADRANT_ORDER,
      t,
    )[1];
  }
  for (let k: number = 0; k < 40; k++) {
    const mid: number = (lo + hi) / 2;
    const rising: boolean = side === "front";
    if (zAt(mid) < z === rising) lo = mid;
    else hi = mid;
  }
  const t: number = (lo + hi) / 2;
  const p: [number, number, number, number] = AutoMovieGeometrySplineCurve.evaluate(
    controls,
    HUMAN_TRUNK_QUADRANT_ORDER,
    t,
  );
  let x: number = p[0];
  let y: number = s.y;
  let zz: number = p[1];
  for (const r of reliefs) {
    const d: number = AutoMovieGeometryLoftRelief.height(r, s.y, t)[0];
    x += d * r.axis[0];
    y += d * r.axis[1];
    zz += d * r.axis[2];
  }
  return [x, y, zz];
}
