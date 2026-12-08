import type {
  IAutoMovieHumanSourceRealization,
  IAutoMovieHumanToePart,
} from "@automovie/interface";

import { humanSiteViewPartLoft } from "../../calibration/site-view-part/humanSiteViewPartLoft";
import { humanToePartDefine } from "./humanToePartDefine";

/**
 * Build the actual toe source and production AST in its observation frame.
 *
 * @evidence contracts/common.md#principled-implementation Projects each generating point onto the supplied foot direction for station, keeps up/across fixed, and gives the original coordinate curves and signed edge laws to SiteViewPart.
 * @evidence contracts/common.md#clear-and-simple-design Existing parallel-axis and site owners perform interpolation and lofting; this builder only owns the anatomical chart and named source data.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts Rejects non-increasing stations instead of clipping a root or tip; no tangent-normal reinterpretation, fitted compensation or final geometry readback is used.
 * @evidence contracts/common.md#meaningful-documentation Distinguishes foot-along station from centreline arclength and a generated apex from a bony endpoint that needs another cap reach.
 * @evidence contracts/performance.md#efficient-algorithms Uses O(n) point projection and site conversion before one shared source/loft build.
 * @evidence contracts/performance.md#reuse-equivalent-work The identical authored axis record is passed to source evaluation and retained on the returned production view.
 * @evidence contracts/performance.md#bound-retention-and-release-resources All arrays belong to the returned source result; no cross-person state or host surface is retained.
 */
export function humanToePartCreate(
  input: IAutoMovieHumanToePart.IInput,
): IAutoMovieHumanSourceRealization {
  return humanSiteViewPartLoft(humanToePartDefine(input));
}
