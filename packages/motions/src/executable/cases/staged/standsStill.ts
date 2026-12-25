import type { IAutoMovieCompilerLocation, IAutoMovieInstantReference, IAutoMovieStagingGroup } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { keptFrom } from "../../../internal/statement/keptFrom";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";

/** A person stands in balance on the places that both feet have at the begin: the act `<person> stands` to the end of the staging, or `<person> waits` until a moment. */
export function standsStill(person: string, location: IAutoMovieCompilerLocation | undefined, lasts: IAutoMovieInstantReference | null = null): IAutoMovieStagingGroup {
  const bears = (end: string) => ({ a: onPart("ground", "top"), b: onPart(person, end), hold: keptFrom(STAGE_START) });
  return AutoMovieMotionContact.bear({
    id: `${person} ${lasts === null ? "stands" : "waits"}`, location, from: STAGE_START, lasts, balanced: [person], pose: UNSTATED,
    ends: [bears("leftHeel"), bears("leftToePads"), bears("rightHeel"), bears("rightToePads")],
  });
}
