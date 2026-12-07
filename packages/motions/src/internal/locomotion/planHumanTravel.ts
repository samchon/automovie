import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IHumanPlan } from "../action-preparation/IHumanPlan";
import { prepareRoutedHumanTravel as prepareRouted } from "../gait-admission/prepareRoutedHumanTravel";
import { planHumanTravelPassing as passing } from "./planHumanTravelPassing";
import { prepareHumanTravelArrived as prepareArrived } from "./prepareHumanTravelArrived";
import { prepareHumanTravelPosture as prepareTravelPosture } from "./prepareHumanTravelPosture";
import { prepareStand } from "./prepareStand";

/**
 * A travel's plan: the entry held, the route's walks and a quiet stand from the
 * arrival.
 */
export function planHumanTravel<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.ITravel<Instant>,
): IHumanPlan {
  if (props.pass !== undefined) return passing(context, props, props.pass);
  const start: number = props.phases.time(props.start);
  const end: number = props.phases.time(props.end);
  const walked: IHumanPlan = prepareRouted(context, props)(start);
  const seconds: number = walked.end;
  if (end - start < seconds - 1e-9)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "from",
      value: props.start,
      feasible:
        end - seconds >= 0
          ? { kind: "range", minimum: 0, maximum: end - seconds, unit: "s" }
          : null,
      reason: `the route takes ${seconds.toFixed(3)} s, but "${String(props.end)}" falls ${(end - start).toFixed(3)} s after "${String(props.start)}"`,
      fix: "open the travel earlier, or size its phase by AutoMovieMotionHumanBase.route",
    });
  const duration: number = props.phases.end;
  // A walk ratio as a ratio of the act: the walk runs from `start`, and a
  // window open at the walk's start or end stays open to the act's.
  function shifted(ratio: number): number {
    return (start + ratio * seconds) / duration;
  }
  // From the arrival the body stands quietly on the walk's last plants: the
  // stand law entered on the walk's final state, so the pelvis settles over
  // the feet from where the walk left it.
  const arrival: number = start + seconds;
  const rest: number = duration - arrival;
  const settled: IAutoMovieMotionHumanActionPlan | undefined =
    rest > 0
      ? prepareStand({
          ...context,
          offset: context.offset + arrival,
          entry: prepareArrived(context)(walked.posture(seconds)),
          params: {},
        })(rest)
      : undefined;
  const variations: NonNullable<IHumanPlan["variations"]> = [
    ...(walked.variations ?? []),
    ...(settled?.variations ?? []),
  ];
  return {
    end: duration,
    events: walked.events.map(
      (event: IAutoMovieMotionEvent): IAutoMovieMotionEvent => ({
        ...event,
        time: start + event.time,
      }),
    ),
    contacts: walked.contacts.map(
      (
        window: IAutoMovieMotionHumanContactWindow,
      ): IAutoMovieMotionHumanContactWindow => ({
        ...window,
        start: window.start <= 0 ? 0 : shifted(window.start),
        end: window.end >= 1 ? 1 : shifted(window.end),
      }),
    ),
    base: walked.base ?? { kind: "standing" },
    ...(walked.defaults === undefined ? {} : { defaults: walked.defaults }),
    ...(variations.length === 0 ? {} : { variations }),
    ...prepareTravelPosture(
      context.entry.posture,
      [{ start, end: arrival, plan: walked }],
      settled === undefined
        ? undefined
        : { start: arrival, end: duration, plan: settled },
    ),
  };
}
