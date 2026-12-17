import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareTimedFall } from "./prepareTimedFall";

/** Expose the prepared fall or just its usable part to the public command. */
export function flightPrepareFall(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFlight.IMeasureFall,
  start: number,
): IAutoMovieResult<IAutoMovieMotionHumanFlight.IPreparedFall, IAutoMovieMotionError, IAutoMovieMotionHumanPreparedPart | null> {
  const fall: ReturnType<typeof prepareTimedFall> = prepareTimedFall(
    context,
    props,
    start,
  );
  return fall.success ? fall : { ...fall, value: fall.value?.part ?? null };
}
