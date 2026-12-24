import type { AutoMovieHumanSide, IAutoMovieFrameOffset, IAutoMovieFrameReference } from "@automovie/interface";

import { shifted } from "../../../internal/statement/shifted";
import { turnedBy } from "../../../internal/test/staging/turnedBy";

/**
 * The site of a bar that stands upright, for a hand that comes from its own side with the thumb up.
 *
 * Its `+X` runs along the bar, its `+Y` looks at the palm and its `+Z` the way the fingers go, which
 * is the `+Z` of the frame.
 *
 * @param frame Middle of the thing, whose `+Y` is up.
 */
export function upright(frame: IAutoMovieFrameReference, side: AutoMovieHumanSide = "right"): IAutoMovieFrameOffset {
  return shifted(frame, undefined, turnedBy("z", side === "right" ? 90 : -90));
}
