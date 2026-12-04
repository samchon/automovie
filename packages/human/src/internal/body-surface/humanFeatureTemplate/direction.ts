import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { AutoMovieHumanSegmentFrame } from "../../../generation/AutoMovieHumanSegmentFrame";

import type { ITemplate } from "./ITemplate";
import { unit } from "./unit";

export function direction(template: ITemplate, normal?: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  if (template.stands !== "host") return unit(AutoMovieHumanSegmentFrame.cross(template.along, template.across));
  if (normal === undefined || !(Math.hypot(normal[0], normal[1], normal[2]) > 0))
    throw new Error("feature template: " + template.name + " stands on its host and needs the host's normal");
  return unit(normal);
}
