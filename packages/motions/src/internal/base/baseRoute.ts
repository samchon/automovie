import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
} from "@automovie/interface";

import type { IHumanPlan } from "../action-preparation/IHumanPlan";
import { preparePlanHumanRoute } from "../locomotion/preparePlanHumanRoute";
import { WALK_LANDING_EVENT } from "../walk-step-schedule/WALK_LANDING_EVENT";

/**
 * Measure a route before the act's phases are laid out: how long the body
 * takes to walk or run it in whole steps from the entry stance, and how many
 * steps it takes.
 */
export function baseRoute(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IRouteMeasure,
): IAutoMovieMotionHumanBase.IRouted {
  const walks: IHumanPlan[] = preparePlanHumanRoute(
    context,
    props,
  )(0, (first: number): number => first);
  const last: IHumanPlan = walks.at(-1)!;
  const before: number = walks
    .slice(0, -1)
    .reduce(
      (sum: number, walk: IHumanPlan): number =>
        sum + walk.end,
      0,
    );
  const footfall: number | undefined = last.events.find(
    (event: IAutoMovieMotionEvent): boolean =>
      event.name === "lastFootfall",
  )?.time;
  return {
    duration: before + last.end,
    steps: walks.reduce(
      (sum: number, walk: IHumanPlan): number =>
        sum +
        walk.events.filter(
          (
            event: IAutoMovieMotionEvent,
          ): boolean => WALK_LANDING_EVENT.test(event.name),
        ).length,
      0,
    ),
    lastFootfall: before + (footfall ?? last.end),
    ...(walks.length > 1
      ? {
          legs: walks.map(
            (walk: IHumanPlan): number => walk.end,
          ),
        }
      : {}),
  };
}
