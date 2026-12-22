import type { IAutoMovieJointPose } from "@automovie/interface";

import type { IClosingLink } from "./IClosingLink";

/** A joint of a digit at these degrees, within its range. */
export function linkPose(link: IClosingLink, flexion: number, abduction: number = 0, twist: number = 0): IAutoMovieJointPose {
  return link.clamp({ bone: link.bone, flexion, abduction, twist });
}
