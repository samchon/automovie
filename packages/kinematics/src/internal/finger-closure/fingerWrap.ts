import type { IAutoMovieJointPose } from "@automovie/interface";

import type { IClosingDigit } from "./IClosingDigit";
import { linkPose } from "./linkPose";

/**
 * The way of a finger round what lies in the palm: from the knuckle opened back
 * and the finger straight to every joint fully bent.
 *
 * @param share How much of its bend each joint comes to.
 * @param aside The abduction of the knuckle on the whole way, in degrees.
 */
export function fingerWrap({ links }: IClosingDigit, share: number, aside: number = 0):
readonly (readonly IAutoMovieJointPose[])[] {
  return [
    links.map((link, i) => linkPose(link, i === 0 ? link.flexion.min : 0, i === 0 ? aside : 0)),
    links.map((link, i) => linkPose(link, share * link.flexion.max, i === 0 ? aside : 0)),
  ];
}
