import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { AutoMovieHumanFeatureTemplate } from "../../../generation/head/face/AutoMovieHumanFeatureTemplate";
import { humanSegmentFrameMid } from "../../kinematics/segment-frame/humanSegmentFrameMid";
import { humanFeatureTemplateAdmit } from "./humanFeatureTemplateAdmit";

/**
 * A feature that runs between two landmarks of one segment: a tendon, a clavicle, a muscle's ridge, a furrow.
 *
 * @param from The landmark it starts at, in the segment's frame, mm.
 * @param to The landmark it ends at.
 * @param span Its name, class, segment, the outward direction there, its half width and its height.
 */
export function humanFeatureTemplateBetween(
  from: AutoMovieVector3Tuple,
  to: AutoMovieVector3Tuple,
  span: AutoMovieHumanFeatureTemplate.ISpan,
): AutoMovieHumanFeatureTemplate.ITemplate {
  const line: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(to, from);
  const length: number = Math.hypot(line[0], line[1], line[2]);
  if (length <= 0)
    throw new Error("feature template: the landmarks of " + span.name + " coincide");
  const along: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.scale(
    line,
    1 / length,
  );
  const side: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(
    span.outward,
    along,
  );
  const breadth: number = Math.hypot(side[0], side[1], side[2]);
  if (
    breadth <=
    1e-9 * Math.hypot(span.outward[0], span.outward[1], span.outward[2])
  )
    throw new Error("feature template: the outward direction of " + span.name + " runs along its span");
  const template: AutoMovieHumanFeatureTemplate.ITemplate = {
    name: span.name,
    class: span.class,
    segment: span.segment,
    centre: humanSegmentFrameMid(from, to),
    along,
    across: AutoMovieGeometrySolidVector.scale(side, 1 / breadth),
    extent: { along: length / 2, across: span.half },
    height: span.height,
    ...(span.squareness === undefined ? {} : { squareness: span.squareness }),
    ...(span.flat === undefined ? {} : { flat: span.flat }),
  };
  humanFeatureTemplateAdmit(template);
  return template;
}
