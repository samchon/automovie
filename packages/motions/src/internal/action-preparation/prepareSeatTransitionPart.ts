import type {
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { withContactWarnings } from "../partner-contact/withContactWarnings";
import type { IHumanPlan } from "./IHumanPlan";
import { prepareBasePhasePlan } from "./prepareBasePhasePlan";
import { readHumanActionPlan } from "./readHumanActionPlan";

/**
 * Place the legacy grounded transition on its authored clock. The shared key
 * curve keeps the time rate continuous through the two event keys. Its
 * inverse is read only during preparation, for contact window endpoints.
 */
export function prepareSeatTransitionPart(
  context: IAutoMovieMotionHumanActionContext,
  plan: IAutoMovieMotionHumanActionPlan,
  [first, second]: readonly [IAutoMovieMotionEvent, IAutoMovieMotionEvent],
  end: number,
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
  return withContactWarnings(
    prepareBasePhasePlan(
      source,
      [
        { time: 0, source: 0 },
        { time: first.time, source: firstAt },
        { time: second.time, source: secondAt },
        { time: end, source: source.end },
      ],
      end,
      [first, second],
      context,
    ),
    placed,
  );
}
