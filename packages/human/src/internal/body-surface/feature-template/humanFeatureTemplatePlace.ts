import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import type { AutoMovieHumanFeatureTemplate } from "../../../generation/head/face/AutoMovieHumanFeatureTemplate";
import { humanSegmentFrameToWorld } from "../../kinematics/segment-frame/humanSegmentFrameToWorld";
import { humanSegmentFrameToWorldDirection } from "../../kinematics/segment-frame/humanSegmentFrameToWorldDirection";

/**
 * The template in the figure's frame, on its segment's frame at whatever pose that frame holds.
 *
 * @param template The feature.
 * @param frame Its segment's frame in the figure's frame.
 */
export function humanFeatureTemplatePlace(
  template: AutoMovieHumanFeatureTemplate.ITemplate,
  frame: IAutoMovieHumanSegmentFrame,
): IPlaced {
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
    normal: AutoMovieGeometrySolidVector.cross(along, across),
  };
}

type IPlaced = AutoMovieHumanFeatureTemplate.IPlaced;
