import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanFlight, IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionInterval } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanFallPart } from "../prepared-tracks/prepareHumanFallPart";

import type { IPreparedFallAt } from "./IPreparedFallAt";
import { prepareFallAt } from "./prepareFallAt";
import { readFallClock } from "./readFallClock";

/**
 * Prepare a fall before timing its opening and touchdown cues.
 */
export function flightPrepareFall(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFlight.IMeasureFall,
  start: number,
): IAutoMovieMotionHumanFlight.IPreparedFall {
  AutoMovieMotionHumanRefusal.Bound.least("start", start, 0, "s");
  const stature: number = context.body.measure.stature;
  const { entry, path }: IPreparedFallAt = prepareFallAt(
    context,
    props,
    start,
  );
  return {
    measure: { ...path.measure },
    inflatedDuration: props.canopy === undefined
      ? 0
      : path.measure.land - path.measure.open - props.canopy.inflation,
    place<Instant extends string>(
      window: IAutoMovieMotionHumanFlight.IFallWindow<Instant>,
    ): IAutoMovieMotionHumanPreparedPart {
      const clock: IAutoMovieMotionInterval = readFallClock(window, start);
      return prepareHumanFallPart(stature, window, clock, entry, path);
    },
  };
}
