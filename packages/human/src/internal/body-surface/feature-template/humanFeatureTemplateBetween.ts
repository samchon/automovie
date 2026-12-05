import type { AutoMovieHumanFeatureTemplate } from "../../../generation/AutoMovieHumanFeatureTemplate";
import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { humanFeatureTemplateAdmit } from "./humanFeatureTemplateAdmit";
import { humanSegmentFrameMid } from "../../kinematics/segment-frame/humanSegmentFrameMid";


/**
 * A feature that runs between two landmarks of one segment: a tendon, a clavicle, a muscle's ridge, a furrow.
 *
 * @param from The landmark it starts at, in the segment's frame, mm.
 * @param to The landmark it ends at.
 * @param span Its name, class, segment, the outward direction there, its half width and its height.
 *
 * @evidence contracts/development/implementation.md#principled-implementation The feature's long direction is the line of its two landmarks, its centre their midpoint and its half length half their distance; its short direction is square to that line and to the outward direction, so its footprint lies on the skin's side of the bone. Premise: the outward direction is not along the span.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One midpoint, one unit vector and one cross product.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts No feature is named in the law; coincident landmarks and an outward direction along the span are refused.
 * @evidence contracts/development/common.md#meaningful-documentation States the frame, the units and what each number of the result is taken from.
 * @evidence contracts/development/implementation.md#efficient-algorithms Constant work.
 * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure map coordinates no shared work.
 * @evidenceExclude contracts/development/implementation.md#bound-retention-and-release-resources Returns one record.
 */
export function humanFeatureTemplateBetween(from: AutoMovieVector3Tuple, to: AutoMovieVector3Tuple, span: AutoMovieHumanFeatureTemplate.ISpan): AutoMovieHumanFeatureTemplate.ITemplate {
  const line: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(
    to,
    from,
  );
  const length: number = Math.hypot(line[0], line[1], line[2]);
  if (length <= 0) throw new Error("feature template: the landmarks of " + span.name + " coincide");
  const along: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.scale(
    line,
    1 / length,
  );
  const side: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.cross(
    span.outward,
    along,
  );
  const breadth: number = Math.hypot(side[0], side[1], side[2]);
  if (breadth <= 1e-9 * Math.hypot(span.outward[0], span.outward[1], span.outward[2])) throw new Error("feature template: the outward direction of " + span.name + " runs along its span");
  const template: AutoMovieHumanFeatureTemplate.ITemplate = {
    name: span.name,
    class: span.class,
    segment: span.segment,
    centre: humanSegmentFrameMid(from, to),
    along,
    across: AutoMovieEngineSolidVector.scale(side, 1 / breadth),
    extent: { along: length / 2, across: span.half },
    height: span.height,
    ...(span.squareness === undefined ? {} : { squareness: span.squareness }),
    ...(span.flat === undefined ? {} : { flat: span.flat }),
  };
  humanFeatureTemplateAdmit(template);
  return template;
}
