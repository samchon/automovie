import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IHumanPlan } from "../action-preparation/IHumanPlan";
import { prepareHumanTravelArrived } from "./prepareHumanTravelArrived";
import { prepareHumanTravelPosture } from "./prepareHumanTravelPosture";
import { prepareStand } from "./prepareStand";

/** Place one leg of an authored route and retain only its realized events. */
export function placeHumanTravelLeg(
  context: IAutoMovieMotionHumanActionContext,
  walked: IHumanPlan,
  start: number,
  duration: number,
  complete: boolean,
  arrived: boolean = complete,
): IAutoMovieResult<IHumanPlan, IAutoMovieMotionError> {
  const arrival: number = start + walked.end;
  const rest: number = duration - arrival;
  const rested: ReturnType<ReturnType<typeof prepareStand>> | undefined =
    arrived && rest > 0
      ? prepareStand({
          ...context,
          offset: context.offset + arrival,
          entry: prepareHumanTravelArrived(context)(walked.posture(walked.end)),
          params: {},
        })(rest)
      : undefined;
  const settled: IAutoMovieMotionHumanActionPlan | undefined = rested?.value ?? undefined;
  const variations: NonNullable<IHumanPlan["variations"]> = [
    ...(walked.variations ?? []),
    ...(settled?.variations ?? []),
  ];
  function shifted(ratio: number): number {
    return (start + ratio * walked.end) / duration;
  }
  const value: IHumanPlan = {
    end: duration,
    events: walked.events
      .filter((event: IAutoMovieMotionEvent): boolean => arrived || event.name !== "arrive")
      .map((event: IAutoMovieMotionEvent): IAutoMovieMotionEvent => ({
        ...event,
        time: start + event.time,
      })),
    contacts: walked.contacts.map(
      (window: IAutoMovieMotionHumanContactWindow): IAutoMovieMotionHumanContactWindow => ({
        ...window,
        start: window.start <= 0 ? 0 : shifted(window.start),
        end: complete && window.end >= 1 ? 1 : shifted(window.end),
      }),
    ),
    ...(walked.base === undefined && !complete ? {} : { base: walked.base ?? { kind: "standing" } }),
    ...(walked.defaults === undefined ? {} : { defaults: walked.defaults }),
    ...(variations.length === 0 ? {} : { variations }),
    ...prepareHumanTravelPosture(
      context.entry.posture,
      [{ start, end: arrival, plan: walked }],
      settled === undefined ? undefined : { start: arrival, end: duration, plan: settled },
    ),
  };
  if (rested === undefined) return { success: true, value };
  return { ...rested, value };
}
