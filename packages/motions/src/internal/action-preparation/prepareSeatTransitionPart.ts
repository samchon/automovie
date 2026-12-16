import type {
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { withContactWarnings } from "../partner-contact/withContactWarnings";
import type { IBasePhaseKey } from "../phase-clock/IBasePhaseKey";
import type { IHumanPlan } from "./IHumanPlan";
import type { ISeatTransitionPace } from "./ISeatTransitionPace";
import { prepareBasePhasePlan } from "./prepareBasePhasePlan";
import { readHumanActionPlan } from "./readHumanActionPlan";

/**
 * Place the legacy grounded transition on its authored clock. The shared key
 * curve keeps the time rate continuous through the two event keys. Its
 * inverse is read only during preparation, for contact window endpoints.
 *
 * With `pace`, the source after `second` keeps its own pace, and so does its
 * lead into `first` when asked. Slack the authored seconds leave holds the
 * entry before the lead and the source's settled pose after it settles. A
 * shorter span than the source's compresses it instead.
 */
export function prepareSeatTransitionPart(
  context: IAutoMovieMotionHumanActionContext,
  plan: IAutoMovieMotionHumanActionPlan,
  [first, second]: readonly [IAutoMovieMotionEvent, IAutoMovieMotionEvent],
  end: number,
  pace?: ISeatTransitionPace,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  const placed: ReturnType<typeof readHumanActionPlan> = readHumanActionPlan(
    plan,
    context,
  );
  if (!placed.success) return { ...placed, value: null };
  const source: IHumanPlan = placed.value;
  const firstAt: number = source.events.find(
    ({ name }: IAutoMovieMotionEvent): boolean => name === first.name,
  )!.time;
  const secondAt: number = source.events.find(
    ({ name }: IAutoMovieMotionEvent): boolean => name === second.name,
  )!.time;
  const lead: number = pace?.lead === true ? first.time - firstAt : 0;
  const settleAt: number = Math.min(
    source.end,
    secondAt + (pace?.settle ?? source.end - secondAt),
  );
  const settled: number =
    pace === undefined ? end : second.time + (settleAt - secondAt);
  // Past the last key the clock holds the source's end at zero rate.
  const closing: IBasePhaseKey[] =
    settled < end
      ? [
          { time: settled, source: settleAt },
          ...(settleAt < source.end ? [{ time: end, source: source.end }] : []),
        ]
      : [{ time: end, source: source.end }];
  return withContactWarnings(
    prepareBasePhasePlan(
      source,
      [
        { time: Math.max(0, lead), source: 0 },
        { time: first.time, source: firstAt },
        { time: second.time, source: secondAt },
        ...closing,
      ],
      end,
      [first, second],
      context,
    ),
    placed,
  );
}
