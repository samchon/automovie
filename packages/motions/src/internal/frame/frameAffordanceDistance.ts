import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { readHumanAffordanceSpan } from "../object-affordances/readHumanAffordanceSpan";

/**
 * Read a signed distance in metres along an affordance's declared length.
 */
export function frameAffordanceDistance(
  context: Pick<IAutoMovieMotionHumanActionContext, "prop">,
  subject: string,
  site: string,
  share: number,
): number {
  return readHumanAffordanceSpan(context, subject, site, share).distance;
}
