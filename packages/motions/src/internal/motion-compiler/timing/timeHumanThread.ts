import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartReachThread,
  IAutoMovieResult,
} from "@automovie/interface";

import { measureHumanReachThread } from "../../apparel/overhead/measureHumanReachThread";
import type { IHumanOperationTiming } from "./IHumanOperationTiming";

/**
 * Time a limb's pass through a garment opening from the entered body: the
 * staged pass's own measure (`measureHumanReachThread`), publishing `opening`
 * when the limb reaches the opening and `clear` when it has cleared it.
 */
export function timeHumanThread(
  context: IAutoMovieMotionHumanActionContext,
  { times: _times, ...passing }: IAutoMovieMotionHumanPartReachThread["props"],
): IAutoMovieResult<IHumanOperationTiming, IAutoMovieMotionError, null> {
  const measured: ReturnType<typeof measureHumanReachThread> =
    measureHumanReachThread(context, passing);
  if (!measured.success) return measured;
  const { opening, clear, end } = measured.value;
  return {
    ...measured,
    value: {
      seconds: end,
      events: [
        { name: "opening", time: opening },
        { name: "clear", time: clear },
      ],
      uses: [],
    },
  };
}
