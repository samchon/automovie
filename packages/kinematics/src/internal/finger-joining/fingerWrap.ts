import type { IAutoMovieJointPose } from "@automovie/interface";

import type { IJoiningDigit } from "./IJoiningDigit";
import { linkPose } from "./linkPose";

/**
 * The way of a finger round what lies in the palm: from the knuckle opened back
 * and the finger straight to every joint fully bent.
 *
 * @param aside The abduction of the knuckle on the whole way, in degrees.
 */
export function fingerWrap(
  { links }: IJoiningDigit,
  aside: number,
): readonly (readonly IAutoMovieJointPose[])[] {
  return [
    links.map((link, i) =>
      linkPose(link, i === 0 ? link.flexion.min : 0, i === 0 ? aside : 0),
    ),
    links.map((link, i) =>
      linkPose(link, link.flexion.max, i === 0 ? aside : 0),
    ),
  ];
}
