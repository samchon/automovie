import type { AutoMovieVector3Tuple, IAutoMovieHumanSegmentFrame } from "@automovie/interface";
import { AutoMovieHumanSegmentFrame } from "../../../generation/AutoMovieHumanSegmentFrame";
import type { AutoMovieHumanFeatureTemplate } from "../../../generation/AutoMovieHumanFeatureTemplate";

import type { ITemplate } from "./ITemplate";

type IPlaced = AutoMovieHumanFeatureTemplate.IPlaced;

export function place(template: ITemplate, frame: IAutoMovieHumanSegmentFrame): IPlaced {
  const along: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.toWorldDirection(
    frame,
    template.along,
  );
  const across: AutoMovieVector3Tuple = AutoMovieHumanSegmentFrame.toWorldDirection(
    frame,
    template.across,
  );
  return {
    centre: AutoMovieHumanSegmentFrame.toWorld(frame, template.centre),
    along,
    across,
    normal: AutoMovieHumanSegmentFrame.cross(along, across),
  };
}
