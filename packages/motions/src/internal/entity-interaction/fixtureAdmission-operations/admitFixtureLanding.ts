import type { IAutoMovieMotionFixture } from "@automovie/interface";

import { admitFixtureRange } from "./admitFixtureRange";

/**
 * A landing index outside the landings.
 */
export function admitFixtureLanding(
  axis: string,
  index: number,
  count: number,
): IAutoMovieMotionFixture.IFailure | null {
  return admitFixtureRange(
    axis,
    index,
    0,
    count - 1,
    "",
    Number.isInteger(index) && index >= 0 && index < count,
  );
}
