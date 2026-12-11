import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareHumanFallPart } from "../prepared-tracks/prepareHumanFallPart";
import type { IPreparedFallAt } from "./IPreparedFallAt";
import { prepareFallAt } from "./prepareFallAt";
import { readFallClock } from "./readFallClock";

/**
 * Prepare a fall through air, with optional canopy inflation.
 */
export function flightFall<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFlight.IFall<Instant>,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, IAutoMovieMotionHumanPreparedPart | null> {
  const start: number = props.phases.time(props.start);
  const clock = readFallClock(props, start);
  if (!clock.success) return clock;
  const fall = prepareFallAt(context, props, start);
  if (!fall.success && fall.value === null) return { ...fall, value: null };
  const { entry, path }: IPreparedFallAt = fall.value!;
  const placed = prepareHumanFallPart(
    context.body.measure.stature,
    props,
    fall.success ? clock.value : { start, end: start + path.measure.land },
    entry,
    path,
  );
  return fall.success ? placed : { ...fall, value: placed.value };
}
