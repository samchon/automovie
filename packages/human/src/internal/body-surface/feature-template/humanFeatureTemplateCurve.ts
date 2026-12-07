import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { AutoMovieHumanFeatureTemplate } from "../../../generation/AutoMovieHumanFeatureTemplate";
import { humanLimbFrameUnit } from "../../kinematics/limb-frame/humanLimbFrameUnit";
import type { IHumanFeatureTemplateLine } from "./IHumanFeatureTemplateLine";
import { humanFeatureTemplateAdmit } from "./humanFeatureTemplateAdmit";
import { humanFeatureTemplateLine } from "./humanFeatureTemplateLine";

/**
 * A ridge's template from its landmarks: the centre line through them (`ITemplate.through`), its middle by arc length as the
 * centre, the line's tangent there as `along`, and `across` square to it and to the outward direction.
 *
 * @param through Three or more landmarks in the segment's frame, mm, in order along the ridge.
 * @param span Its name, class, segment, the outward direction, its half width and its height.
 *
 * @evidence contracts/development/implementation.md#principled-implementation The centre line is the natural C2 cubic through the landmarks by chord length (`line`); every other number of the record is read on that line, so the record and its line cannot disagree.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One line, one middle, one cross product.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Fewer than three landmarks, coincident neighbours and an outward direction along the line's middle are refused.
 * @evidence contracts/development/common.md#meaningful-documentation States the frame, the units and what each number of the result is read from.
 * @evidence contracts/development/implementation.md#efficient-algorithms One spline per coordinate and one arc-length quadrature per interval.
 * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure map coordinates no shared work.
 * @evidenceExclude contracts/development/implementation.md#bound-retention-and-release-resources Returns one record.
 */
export function humanFeatureTemplateCurve(through: readonly AutoMovieVector3Tuple[], span: AutoMovieHumanFeatureTemplate.ISpan): AutoMovieHumanFeatureTemplate.ITemplate {
  const centre: IHumanFeatureTemplateLine = humanFeatureTemplateLine(through);
  const middle: number = centre.at(centre.length / 2);
  const along: AutoMovieVector3Tuple = humanLimbFrameUnit(
    centre.tangent(middle),
  );
  const side: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.cross(
    span.outward,
    along,
  );
  const breadth: number = Math.hypot(side[0], side[1], side[2]);
  if (breadth <= 1e-9 * Math.hypot(span.outward[0], span.outward[1], span.outward[2])) throw new Error("feature template: the outward direction of " + span.name + " runs along its centre line");
  const template: AutoMovieHumanFeatureTemplate.ITemplate = {
    name: span.name,
    class: span.class,
    segment: span.segment,
    centre: centre.point(middle),
    along,
    across: AutoMovieEngineSolidVector.scale(side, 1 / breadth),
    extent: { along: centre.length / 2, across: span.half },
    height: span.height,
    ...(span.squareness === undefined ? {} : { squareness: span.squareness }),
    ...(span.flat === undefined ? {} : { flat: span.flat }),
    through: through.map(
      (p: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [p[0], p[1], p[2]],
    ),
  };
  humanFeatureTemplateAdmit(template);
  return template;
}
