import type {
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartTravel,
  IAutoMovieMotionHumanVariation,
  IAutoMovieResult,
} from "@automovie/interface";

import { noHumanMotionValue } from "../../human-refusal-diagnostics/noHumanMotionValue";
import { readHumanValidation } from "../../human-refusal-diagnostics/readHumanValidation";
import { preparePlanHumanRoute } from "../../locomotion/preparePlanHumanRoute";
import { WALK_LANDING_EVENT } from "../../walk-step-schedule/WALK_LANDING_EVENT";
import type { IHumanOperationTiming } from "./IHumanOperationTiming";

/**
 * Time a route by the steps the gait plans for it.
 *
 * A route that stops on a frame publishes that arrival under the name its
 * `pass` gives, and its landings and last footfall as the walk does.
 */
export function timeHumanRoute(
  context: IAutoMovieMotionHumanActionContext,
  { pass, ...route }: IAutoMovieMotionHumanPartTravel["props"],
): IAutoMovieResult<IHumanOperationTiming, IAutoMovieMotionError, null> {
  type IPlanned = ReturnType<ReturnType<typeof preparePlanHumanRoute>>;
  const read: IAutoMovieResult<IPlanned, IAutoMovieMotionError, null> =
    readHumanValidation(context, () =>
      preparePlanHumanRoute(context, {
        ...route,
        ...(pass === undefined ? {} : { pass: pass.target }),
      })(0, (first: number): number => first),
    );
  if (!read.success) return read;
  const planned: IPlanned = read.value;
  if (!planned.success) return noHumanMotionValue(planned);
  const events: IAutoMovieMotionEvent[] = [];
  const uses: IAutoMovieMotionHumanVariation.IUse[] = [];
  let seconds: number = 0;
  for (const [index, { plan }] of planned.value.entries()) {
    const closes: boolean = index === planned.value.length - 1;
    for (const { name, time } of plan.events)
      if (
        WALK_LANDING_EVENT.test(name) ||
        (closes && name === "lastFootfall")
      )
        events.push({ name, time: seconds + time });
    uses.push(...(plan.variations ?? []));
    seconds += plan.end;
    if (!closes && pass !== undefined)
      events.push({ name: pass.time, time: seconds });
  }
  return { ...planned, value: { seconds, events, uses } };
}
