import type { IAutoMovieFrameOffset, IAutoMovieFrameReference } from "@automovie/interface";

import { shifted } from "../../../internal/statement/shifted";
import { turnedBy } from "../../../internal/statement/turnedBy";

/**
 * A place that goes some degrees round an axis of a frame and keeps the axes of that frame.
 *
 * @param about The frame in the middle.
 * @param out Where the place is at 0 degrees, along the axes of `about`.
 * @param axis The axis that it goes round.
 * @param degrees By the right-hand rule.
 */
export function circled(about: IAutoMovieFrameReference, out: IAutoMovieFrameOffset.IShift, axis: "x" | "y" | "z", degrees: number): IAutoMovieFrameOffset {
  return shifted(shifted(about, undefined, turnedBy(axis, degrees)), out, turnedBy(axis, -degrees));
}
