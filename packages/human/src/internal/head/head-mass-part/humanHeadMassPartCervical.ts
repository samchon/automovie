import type { IAutoMovieHumanHeadLandmarks, IAutoMovieHumanHeadLayout, IAutoMovieHumanHeadMassPart } from "@automovie/interface";
import { HUMAN_HEAD_MASS_PART_HEIGHT_DEPTH } from "./HUMAN_HEAD_MASS_PART_HEIGHT_DEPTH";
import { HUMAN_HEAD_PRIOR_PRIOR } from "../head-prior/HUMAN_HEAD_PRIOR_PRIOR";


/**
 * Clinical C from Legan and Burstone 1980 pp745-746, Fig1 and Table1.
 * Their constructed Gn' is Sn-Pg' intersected by the line from Me'
 * making Sn-Gn'-C=100 degrees. C then stands Sn-Gn'/1.2 along that
 * posterior line. The posterior branch and population means are explicit
 * construction assumptions; neither contour Gn nor an individual neck
 * tangent/curvature is supplied by the public inputs. This is a sagittal
 * two-dimensional segment ratio, not a vertical-height projection.
 *
 * @param plan The landmark skeleton.
 * @returns `[x, y]`, mm.
 *
 * @evidence contracts/common.md#principled-implementation Intersects the adopted clinical sagittal construction and applies its cohort segment ratio.
 * @evidence contracts/common.md#clear-and-simple-design A diagnostic datum is separate from production front-source authoring.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts Does not impose that datum, a flat jet or cohort mean as an individual skin target; a singular intersection throws.
 * @evidence contracts/common.md#meaningful-documentation Names the primary clinical construction, population assumption and two-dimensional metric.
 * @evidence contracts/performance.md#efficient-algorithms Constant trigonometry and a two-line intersection.
 * @evidenceExclude contracts/performance.md#reuse-equivalent-work No prepared source is constructed.
 * @evidenceExclude contracts/performance.md#bound-retention-and-release-resources Returns one fresh two-number diagnostic.
 */
export function humanHeadMassPartCervical(
  plan: IAutoMovieHumanHeadLayout,
): IAutoMovieHumanHeadMassPart.CervicalResult {
  const m: IAutoMovieHumanHeadLandmarks = plan.landmarks;
  const dx: number = m.subnasale[0] - m.pogonion[0];
  const dy: number = m.subnasale[1] - m.pogonion[1];
  const up: number = Math.atan2(dy, dx);
  const throat: number =
    up + (HUMAN_HEAD_PRIOR_PRIOR.mandible.throatAngle * Math.PI) / 180;
  const ux: number = Math.cos(throat);
  const uy: number = Math.sin(throat);
  const determinant: number = dx * uy - dy * ux;
  if (determinant === 0)
    throw new Error("Head clinical Gn' has no Sn-Pg'/C-Me' intersection");
  const t: number =
    ((m.menton[0] - m.pogonion[0]) * uy -
      (m.menton[1] - m.pogonion[1]) * ux) /
    determinant;
  const gn: [number, number] = [
    m.pogonion[0] + t * dx,
    m.pogonion[1] + t * dy,
  ];
  const depth: number =
    Math.hypot(m.subnasale[0] - gn[0], m.subnasale[1] - gn[1]) / HUMAN_HEAD_MASS_PART_HEIGHT_DEPTH;
  return [gn[0] + depth * ux, gn[1] + depth * uy];
}
