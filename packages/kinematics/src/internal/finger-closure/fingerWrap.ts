import type { IAutoMovieJointPose } from "@automovie/interface";

import type { IClosingDigit } from "./IClosingDigit";
import { linkPose } from "./linkPose";

/**
 * The way of a finger round what lies in the palm: from the knuckle opened back
 * and the finger straight to every joint fully bent.
 *
 * @param share How much of its bend each joint comes to.
 */
export function fingerWrap({ links }: IClosingDigit, share: number): readonly (readonly IAutoMovieJointPose[])[] {
  return [
    links.map((link, i) => linkPose(link, i === 0 ? link.flexion.min : 0)),
    links.map((link) => linkPose(link, share * link.flexion.max)),
  ];
}
