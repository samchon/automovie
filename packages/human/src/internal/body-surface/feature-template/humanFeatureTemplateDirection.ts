import type { AutoMovieHumanFeatureTemplate } from "../../../generation/AutoMovieHumanFeatureTemplate";
import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { humanLimbFrameUnit } from "../../kinematics/limb-frame/humanLimbFrameUnit";


/**
 * The unit direction a template's height stands along at a point: the footprint's normal `along x across`, or for a template
 * standing on its host (`stands: "host"`) the host wall's normal given there.
 *
 * @param template The feature.
 * @param normal The host wall's normal at the point; needed only by a host-standing template.
 *
 * @evidence contracts/development/implementation.md#principled-implementation The two meanings of `stands`, unit length.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One branch.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts A host-standing template without a nonzero normal is refused; nothing substitutes the frame's.
 * @evidence contracts/development/common.md#meaningful-documentation States which direction each choice gives.
 * @evidence contracts/development/implementation.md#efficient-algorithms Constant work.
 * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure reading coordinates no shared work.
 * @evidenceExclude contracts/development/implementation.md#bound-retention-and-release-resources Owns nothing.
 */
export function humanFeatureTemplateDirection(template: AutoMovieHumanFeatureTemplate.ITemplate, normal?: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  if (template.stands !== "host") return humanLimbFrameUnit(AutoMovieEngineSolidVector.cross(template.along, template.across));
  if (normal === undefined || !(Math.hypot(normal[0], normal[1], normal[2]) > 0))
    throw new Error("feature template: " + template.name + " stands on its host and needs the host's normal");
  return humanLimbFrameUnit(normal);
}
