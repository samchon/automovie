import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanFlight, IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionInterval } from "@automovie/interface";
import { prepareHumanFallPart } from "../prepared-tracks/prepareHumanFallPart";

import { readFallClock } from "./readFallClock";
import type { IPreparedFallAt } from "./IPreparedFallAt";
import { prepareFallAt } from "./prepareFallAt";

/**
 * Prepare a fall through air, with optional canopy inflation.
 */
export function flightFall<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFlight.IFall<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const clock: IAutoMovieMotionInterval = readFallClock(
    props,
    props.phases.time(props.start),
  );
  const { entry, path }: IPreparedFallAt = prepareFallAt(
    context,
    props,
    clock.start,
  );
  return prepareHumanFallPart(
    context.body.measure.stature,
    props,
    clock,
    entry,
    path,
  );
}
