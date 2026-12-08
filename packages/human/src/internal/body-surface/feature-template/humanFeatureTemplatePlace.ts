import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import type { AutoMovieHumanFeatureTemplate } from "../../../generation/AutoMovieHumanFeatureTemplate";
import { humanSegmentFrameToWorld } from "../../kinematics/segment-frame/humanSegmentFrameToWorld";
import { humanSegmentFrameToWorldDirection } from "../../kinematics/segment-frame/humanSegmentFrameToWorldDirection";

/**
 * The template in the figure's frame, on its segment's frame at whatever pose that frame holds.
 *
 * @param template The feature.
 * @param frame Its segment's frame in the figure's frame.
 *
 * @evidence contracts/development/implementation.md#principled-implementation A point and two directions stated in a frame are carried by that frame's rigid map, so the feature keeps its place on the bone at every pose.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure Three frame maps and one cross product.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Nothing is read from a skin or a chart.
 * @evidence contracts/development/common.md#meaningful-documentation States the frame and what the normal is.
 * @evidence contracts/development/implementation.md#efficient-algorithms Constant work.
 * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure map coordinates no shared work.
 * @evidenceExclude contracts/development/implementation.md#bound-retention-and-release-resources Returns one record.
 */
export function humanFeatureTemplatePlace(template: AutoMovieHumanFeatureTemplate.ITemplate, frame: IAutoMovieHumanSegmentFrame): IPlaced {
  const along: AutoMovieVector3Tuple = humanSegmentFrameToWorldDirection(
    frame,
    template.along,
  );
  const across: AutoMovieVector3Tuple = humanSegmentFrameToWorldDirection(
    frame,
    template.across,
  );
  return {
    centre: humanSegmentFrameToWorld(frame, template.centre),
    along,
    across,
    normal: AutoMovieEngineSolidVector.cross(along, across),
  };
}

type IPlaced = AutoMovieHumanFeatureTemplate.IPlaced;
