import type { AutoMovieHumanSide, IAutoMovieFrameOffset } from "@automovie/interface";

import { shifted } from "../../../internal/statement/shifted";
import { onPart } from "../../../internal/test/staging/onPart";
import { turnedBy } from "../../../internal/test/staging/turnedBy";

/**
 * The front of a fist as a site: its `+Y` looks the way that the knuckles point and its `+Z` out of
 * the back of the hand.
 *
 * It is chosen for the hand of an average man.
 */
export function knucklesOf(person: string, side: AutoMovieHumanSide = "right"): IAutoMovieFrameOffset {
  return shifted(onPart(person, `${side}Palm`), { z: knucklesOf.AHEAD }, turnedBy("x", 90));
}
export namespace knucklesOf {
  /** Metres from the middle of the palm to the front of the bent fingers. */
  export const AHEAD: number = 0.06;
}
