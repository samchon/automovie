import type { IAutoMovieCompilerLocation, IAutoMovieFrameReference, IAutoMovieStagingGroup } from "@automovie/interface";

import { OPEN } from "../../../internal/statement/OPEN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { keptFrom } from "../../../internal/statement/keptFrom";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";

/**
 * A person sits in balance on the place that the seat and both feet have at the begin, to the end
 * of the staging. The trunk may lean as it likes: the act `<person> sits`.
 *
 * @param seat What bears the seat.
 * @param floor What bears the feet, the ground when absent. `null`, other acts have them.
 */
export function sitsStill(person: string, location: IAutoMovieCompilerLocation | undefined, seat: IAutoMovieFrameReference, floor: IAutoMovieFrameReference | null = onPart("ground", "top")): IAutoMovieStagingGroup {
  const soles = floor === null ? [] : ["leftHeel", "leftToePads", "rightHeel", "rightToePads"].map((end) => ({ a: floor, b: onPart(person, end), hold: keptFrom(STAGE_START) }));
  return AutoMovieMotionContact.bear({
    id: `${person} sits`, location, from: STAGE_START, lasts: null, balanced: [person], pose: UNSTATED,
    // The pelvis tips over the seat bones as the trunk leans.
    ends: [{ a: seat, b: onPart(person, "seat"), hold: { ...keptFrom(STAGE_START), turnX: OPEN } }, ...soles],
  });
}
