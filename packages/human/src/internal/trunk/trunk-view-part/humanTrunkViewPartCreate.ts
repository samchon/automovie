import type {
  IAutoMovieHumanSourceRealization,
  IAutoMovieHumanTrunkViewPart,
  IAutoMovieHumanTrunkViews,
} from "@automovie/interface";

import { humanSiteViewPartLoft } from "../../calibration/site-view-part/humanSiteViewPartLoft";
import { humanTrunkViewPartDefine } from "./humanTrunkViewPartDefine";

/**
 * Build the trunk base from its views.
 *
 * @param views The perineum and the sites' knots.
 * @param top Optional upper source support. A shared neck restricts the actual part to its regular end; standalone callers can explicitly retain the closure.
 * @returns The part, its loft and the diagnostics; generation keeps going on a null loft, whose diagnostics say why.
 *
 * @evidence contracts/common.md#principled-implementation Named values and the derived pole/axis remain fixed. Signed scalar hulls author noncrossing closed-span edges; the top secant and zero second derivative are normalized angle jets, not finite physical-station jets. This supplies an internal cap without certifying final-surface G2.
 * @evidence contracts/common.md#clear-and-simple-design Converts the trunk's anatomical view record into the shared body view builder; the optional pole is an internal closure point owned by the head/trunk connection.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts The pole has no person selector or fitted position; its caller derives it from the neck section and the head's defining axis. Malformed sites and a closure outside its station order produce diagnostics.
 * @evidence contracts/common.md#meaningful-documentation States the anatomical/chart mapping, source of the hidden pole, standalone open-end behavior and failure publication.
 * @evidence contracts/performance.md#efficient-algorithms Converts n named sites and m retained back rows into shared scalar declarations. TrunkAxis prepares and combines their common partition with O((n+m) squared) small-list identity scans; the shared operator owns loft generation and sampling cost.
 * @evidence contracts/performance.md#reuse-equivalent-work The same converted view record is the operator input and the tree input through SiteViewPart, so no second geometric definition owns the cap.
 * @evidence contracts/performance.md#bound-retention-and-release-resources The returned view and loft belong to this call's result; the conversion retains no cache or host resource.
 */
export function humanTrunkViewPartCreate(
  views: IAutoMovieHumanTrunkViews,
  top?: IAutoMovieHumanTrunkViewPart.ITop,
): IAutoMovieHumanSourceRealization {
  return humanSiteViewPartLoft(humanTrunkViewPartDefine(views, top));
}
