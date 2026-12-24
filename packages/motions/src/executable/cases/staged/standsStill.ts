import type { IAutoMovieCompilerLocation, IAutoMovieStagingGroup } from "@automovie/interface";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { keptFrom } from "../../../internal/statement/keptFrom";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";

/** A person stands in balance on the places that both feet have at the begin, to the end of the staging. */
export function standsStill(person: string, location: IAutoMovieCompilerLocation | undefined): IAutoMovieStagingGroup {
  const bears = (end: string) => ({ a: onPart("ground", "top"), b: onPart(person, end), hold: keptFrom(STAGE_START) });
  return AutoMovieMotionContact.bear({
    id: `${person} stands`, location, from: STAGE_START, lasts: null, balanced: [person], pose: UNSTATED,
    ends: [bears("leftHeel"), bears("leftToePads"), bears("rightHeel"), bears("rightToePads")],
  });
}
