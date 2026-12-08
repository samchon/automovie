import type {
  IAutoMovieHumanConicSection,
  IAutoMovieViewChain,
} from "@automovie/interface";

import { humanConicSectionMatchShoulders } from "../../conic/conic-section/humanConicSectionMatchShoulders";
import type { IHumanCurvatureMatchParams } from "./IHumanCurvatureMatchParams";
import { humanCurvatureMatchShare } from "./humanCurvatureMatchShare";

/**
 * Blend the two conic shoulders meeting at `params.anchor` toward geometric-mean
 * endpoint curvature according to the C2 plateau weight at `stationMm`.
 *
 * Mathematical basis (`Derived`):
 * - Evaluates `alpha = humanCurvatureMatchShare(stationMm, params)` in `[0, 1]`.
 * - Delegates log-space weight interpolation
 *   `w_i(alpha) = w_i^(1 - alpha) * w_i*^alpha` to
 *   `humanConicSectionMatchShoulders`, keeping both rational weights strictly
 *   positive and all section anchors, tangents, and control triangles fixed.
 */
export function blendHumanCurvatureMatch(
  chain: IAutoMovieViewChain.IInput,
  layout: IAutoMovieHumanConicSection.ILayout,
  stationMm: number,
  params: IHumanCurvatureMatchParams,
): readonly [previousShoulder: number, currentShoulder: number] {
  const count: number = chain.points.length;
  if (
    !Number.isInteger(params.anchor) ||
    params.anchor < 0 ||
    params.anchor >= count
  )
    throw new Error(
      "curvature match anchor must lie in [0, chain.points.length - 1]",
    );
  const share: number = humanCurvatureMatchShare(stationMm, params);
  return humanConicSectionMatchShoulders(chain, layout, params.anchor, share);
}
