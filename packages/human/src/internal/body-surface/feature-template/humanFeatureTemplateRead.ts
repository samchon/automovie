import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { AutoMovieHumanFeatureTemplate } from "../../../generation/head/face/AutoMovieHumanFeatureTemplate";
import { humanLimbFrameUnit } from "../../kinematics/limb-frame/humanLimbFrameUnit";
import type { IHumanFeatureTemplateLine } from "./IHumanFeatureTemplateLine";
import { humanFeatureTemplateAdmit } from "./humanFeatureTemplateAdmit";
import { humanFeatureTemplateDirection } from "./humanFeatureTemplateDirection";
import { humanFeatureTemplateLine } from "./humanFeatureTemplateLine";

/**
 * Where a point of the segment's frame stands in a template's footprint. On a straight template, its offsets from the centre along
 * `along` and `across`. On a ridge, the arc length from the centre line's middle to the line's point nearest it, and its signed
 * distance from that point along the line's own `across` there, `unit(n x T)`, `T` the line's tangent and `n` the height's direction
 * (`direction`).
 *
 * @param template The feature.
 * @param p The point in the segment's frame, mm.
 * @param normal The host wall's unit normal at `p`, which a template standing on its host (`stands: "host"`) needs; otherwise unread.
 */
export function humanFeatureTemplateRead(
  template: AutoMovieHumanFeatureTemplate.ITemplate,
  p: AutoMovieVector3Tuple,
  normal?: AutoMovieVector3Tuple,
): AutoMovieHumanFeatureTemplate.IReading {
  humanFeatureTemplateAdmit(template);
  const n: AutoMovieVector3Tuple = humanFeatureTemplateDirection(
    template,
    normal,
  );
  if (template.through === undefined) {
    const d: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(
      p,
      template.centre,
    );
    return {
      x: AutoMovieGeometrySolidVector.dot(d, template.along),
      y: AutoMovieGeometrySolidVector.dot(d, template.across),
    };
  }
  const centre: IHumanFeatureTemplateLine = humanFeatureTemplateLine(
    template.through,
  );
  const u: number = centre.nearest(p);
  const tangent: AutoMovieVector3Tuple = centre.tangent(u);
  const across: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(
    n,
    tangent,
  );
  const length: number = Math.hypot(across[0], across[1], across[2]);
  if (length <= 0)
    throw new Error("feature template: the height of " + template.name + " stands along its centre line");
  const offset: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(
    p,
    centre.point(u),
  );
  // Past an end the line runs on along its end tangent, so a point beyond it reads past `x = +-a` and meets the end's ramp.
  const past: number = u <= 0 || u >= centre.end
    ? AutoMovieGeometrySolidVector.dot(offset, humanLimbFrameUnit(tangent))
    : 0;
  return {
    x: centre.arc(u) - centre.length / 2 + past,
    y: AutoMovieGeometrySolidVector.dot(
      offset,
      AutoMovieGeometrySolidVector.scale(across, 1 / length),
    ),
  };
}
