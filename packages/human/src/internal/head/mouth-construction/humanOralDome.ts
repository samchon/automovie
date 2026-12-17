import type { IAutoMovieHumanToothPlacement } from "@automovie/interface";

import { HUMAN_MOUTH_PRIOR_MUCOSA } from "../mouth-prior/HUMAN_MOUTH_PRIOR_MUCOSA";

/** Sagittal parabolas of the vestibule, shared by placement and lofting. */
export function humanOralDome(
  upper: IAutoMovieHumanToothPlacement,
  lower: IAutoMovieHumanToothPlacement,
  centre: number,
  up: number,
  down: number,
  clearance: number,
): {
  top: number;
  middle: number;
  upperFornix: number;
  lowerFornix: number;
  reachUp: number;
  reachDown: number;
} {
  function labialAt(t: IAutoMovieHumanToothPlacement, y: number): number {
    const k: number = (y - t.neck[1]) / t.axis[1];
    return t.neck[0] + t.axis[0] * k + (t.out[0] * t.crown.depth) / 2;
  }
  const mucosa: number = HUMAN_MOUTH_PRIOR_MUCOSA;
  const upperFornix: number = centre + up;
  // The vestibule curves away on either side of the lower incisors.
  // Keep one mucosal thickness under the attached gum across that bend.
  const lowerFornix: number = centre - down - mucosa;
  const upperEdge: number = upper.neck[1] + upper.axis[1] * upper.crown.height;
  const top: number =
    Math.max(labialAt(upper, upperFornix), labialAt(upper, upperEdge)) +
      mucosa +
      clearance;
  return {
    top,
    middle: centre + (up - down) / 2,
    upperFornix,
    lowerFornix,
    reachUp: top - (labialAt(upper, upperFornix) + mucosa),
    reachDown: top - (labialAt(lower, lowerFornix) + mucosa),
  };
}
