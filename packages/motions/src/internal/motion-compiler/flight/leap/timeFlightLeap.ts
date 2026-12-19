import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IHumanOperationTiming } from "../../timing/IHumanOperationTiming";
import { measureFlightLeap } from "./measureFlightLeap";

/**
 * Time the physically measured span of a leap from a moving seat.
 *
 * The deleted public solver measured only the release and its descending floor
 * crossing; the rise back to standing remained an authored clock span. This
 * timing therefore publishes `left` and `touchdown`, but no `stood` event:
 * inventing a recovery duration would make the clock say more than the law
 * measures.
 */
export function timeFlightLeap<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: Omit<IAutoMovieMotionHumanFlight.ILeap<Instant>, "phases">,
): IAutoMovieResult<IHumanOperationTiming, IAutoMovieMotionError, null> {
  const measured: ReturnType<typeof measureFlightLeap> = measureFlightLeap(
    context,
    {
      seat: props.seat,
      time: 0,
      ...(props.push === undefined ? {} : { push: props.push }),
    },
  );
  if (!measured.success) return { ...measured, value: null };
  const { duration } = measured.value;
  return {
    ...measured,
    value: {
      seconds: duration,
      events: [
        { name: "left", time: 0 },
        { name: "touchdown", time: duration },
      ],
      uses: [],
    },
  };
}
