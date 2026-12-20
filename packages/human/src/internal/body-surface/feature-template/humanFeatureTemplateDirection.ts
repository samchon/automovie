import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { AutoMovieHumanFeatureTemplate } from "../../../generation/head/face/AutoMovieHumanFeatureTemplate";
import { humanLimbFrameUnit } from "../../kinematics/limb-frame/humanLimbFrameUnit";

/**
 * The unit direction a template's height stands along at a point: the footprint's normal `along x across`, or for a template
 * standing on its host (`stands: "host"`) the host wall's normal given there.
 *
 * @param template The feature.
 * @param normal The host wall's normal at the point; needed only by a host-standing template.
 */
export function humanFeatureTemplateDirection(
  template: AutoMovieHumanFeatureTemplate.ITemplate,
  normal?: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  if (template.stands !== "host")
    return humanLimbFrameUnit(AutoMovieGeometrySolidVector.cross(template.along, template.across));
  if (normal === undefined || Math.hypot(normal[0], normal[1], normal[2]) === 0)
    throw new Error("feature template: " + template.name + " stands on its host and needs the host's normal");
  return humanLimbFrameUnit(normal);
}
