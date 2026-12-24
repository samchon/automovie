import type { AutoMovieHumanSide, IAutoMovieFrameOffset, IAutoMovieNumberLength } from "@automovie/interface";

import { shifted } from "../../../internal/statement/shifted";
import { onPart } from "../../../internal/statement/onPart";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { sized } from "../../../internal/whole-body/sized";

/**
 * The front of a fist as a site: its `+Y` looks the way that the knuckles point and its `+Z` out of
 * the back of the hand.
 */
export function knucklesOf(person: string, side: AutoMovieHumanSide = "right"): IAutoMovieFrameOffset {
  return shifted(onPart(person, `${side}Palm`), { z: knucklesOf.ahead(person, side) }, turnedBy("x", 90));
}
export namespace knucklesOf {
  /** From the middle of the palm to the front of the bent fingers, a little past the joints at which they begin. `times` turns it round or scales it. */
  export function ahead(person: string, side: AutoMovieHumanSide = "right", times: number = 1): IAutoMovieNumberLength {
    return sized.of({ body: person, from: `${side}Palm`, to: `${side}MiddleProximal` }, 1.2 * times);
  }
}
