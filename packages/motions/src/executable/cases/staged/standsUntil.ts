import type { IAutoMovieInstantReference, IAutoMovieStagingGroup } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { keptFrom } from "../../../internal/statement/keptFrom";
import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/test/staging/onPart";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";

/** A person stands on the places that both feet have at the begin until something else bears them. */
export function standsUntil(person: string, lasts: IAutoMovieInstantReference): IAutoMovieStagingGroup {
  const bears = (end: string) => ({ a: onPart("ground", "top"), b: onPart(person, end), hold: keptFrom(STAGE_START) });
  return AutoMovieMotionContact.bear({
    id: `${person} waits`, location: here(), from: STAGE_START, lasts, balanced: [person], pose: UNSTATED,
    ends: [bears("leftHeel"), bears("leftToePads"), bears("rightHeel"), bears("rightToePads")],
  });
}
