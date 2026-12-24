import type { IAutoMovieFrameReference, IAutoMovieStagingGroup } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/test/staging/onPart";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";

/**
 * Wheels of a thing roll on what bears it, each as the act `<thing> <wheel> rolls`. How the thing
 * goes is stated elsewhere, and each wheel turns with it.
 *
 * @param wheels Joints about which they turn.
 *
 * @todo The turn of a wheel that nothing else moves waits for contacts that roll. It is then found
 *   from the way of its thing.
 */
export function rollsOn(thing: string, wheels: readonly string[], ground: IAutoMovieFrameReference = onPart("ground", "top")): readonly IAutoMovieStagingGroup[] {
  return wheels.map((wheel) => AutoMovieMotionContact.roll({ id: `${thing} ${wheel} rolls`, location: here(), from: STAGE_START, a: ground, b: onPart(thing, `${wheel}#tread`), way: null, lasts: null }));
}
