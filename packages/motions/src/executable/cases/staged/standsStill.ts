import type { IAutoMovieCompilerLocation, IAutoMovieInstantReference, IAutoMovieStagingGroup } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { GROUND_TOP } from "./GROUND_TOP";
import { staysOn } from "./staysOn";

/**
 * A person stands in balance on the places that both feet have at the begin: the act `<person> stands` to the end of the staging, or `<person> waits` until a moment.
 *
 * @param from When it begins, for one who stood there before by another act.
 */
export function standsStill(person: string, location: IAutoMovieCompilerLocation | undefined, lasts: IAutoMovieInstantReference | null = null, from: IAutoMovieInstantReference = STAGE_START): IAutoMovieStagingGroup {
  const bears = (end: string) => staysOn(GROUND_TOP, end, person);
  return AutoMovieMotionContact.bear({
    id: `${person} ${lasts === null ? "stands" : "waits"}`, location, from, lasts, balanced: [person], pose: UNSTATED,
    ends: [bears("leftHeel"), bears("leftToePads"), bears("rightHeel"), bears("rightToePads")],
  });
}
