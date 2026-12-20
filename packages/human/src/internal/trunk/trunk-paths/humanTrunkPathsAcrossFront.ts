import {
  AutoMovieGeometryLoftRelief,
  AutoMovieGeometrySplineCurve,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanTrunkSection,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import { HUMAN_TRUNK_GUIDES_KNOT } from "../trunk-guides/HUMAN_TRUNK_GUIDES_KNOT";
import { HUMAN_TRUNK_QUADRANT_ORDER } from "../trunk-quadrant/HUMAN_TRUNK_QUADRANT_ORDER";
import { humanTrunkQuadrantPhase } from "../trunk-quadrant/humanTrunkQuadrantPhase";
import { humanTrunkRingControls } from "../trunk-ring/humanTrunkRingControls";
import { humanTrunkPathsTaut } from "./humanTrunkPathsTaut";

/**
 * ISO 8559-1 5.4.7, across front width: between the anterior axillary fold
 * points over the front of the section at the axilla, taut.
 */
export function humanTrunkPathsAcrossFront(
  s: IAutoMovieHumanTrunkSection,
  reliefs: readonly IAutoMovieLoftRelief[],
): number {
  const controls: number[] = humanTrunkRingControls(s);
  const A: number = humanTrunkQuadrantPhase(
    HUMAN_TRUNK_GUIDES_KNOT.anteriorAxillary,
  );
  function at(t: number): AutoMovieVector3Tuple {
    const p: [number, number, number, number] = AutoMovieGeometrySplineCurve.evaluate(
      controls,
      HUMAN_TRUNK_QUADRANT_ORDER,
      t,
    );
    let x: number = p[0];
    let z: number = p[1];
    for (const r of reliefs) {
      const d: number = AutoMovieGeometryLoftRelief.height(r, s.y, t)[0];
      x += d * r.axis[0];
      z += d * r.axis[2];
    }
    return [x, s.y, z];
  }
  // From the right fold point over the front to the left one; the tape
  // bridges the hollow between the breasts, so the midline is not an end.
  const points: AutoMovieVector3Tuple[] = [];
  for (let i: number = -59; i < 60; i++) points.push(at(A * (i / 60)));
  return humanTrunkPathsTaut(at(-A), at(A), [1, 0, 0], points);
}
