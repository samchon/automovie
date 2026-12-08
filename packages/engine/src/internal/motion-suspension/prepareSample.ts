import type { IAutoMovieMotionSuspension } from "@automovie/interface";

import type { IAdvance } from "./IAdvance";
import type { ISample as ISampleInternal } from "./ISample";
import type { prepareBody } from "./prepareBody";

/** Read an interval's chassis-local response at elapsed seconds. */
export function prepareSample(
  body: ReturnType<typeof prepareBody>,
  advances: readonly IAdvance[],
): ISampleInternal {
  const [pitch, roll, heave] = advances;
  return (t: number): IAutoMovieMotionSuspension.ISample =>
    body(pitch!(t).value.x, roll!(t).value.x, heave!(t).value.x);
}
