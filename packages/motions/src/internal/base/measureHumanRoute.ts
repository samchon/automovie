import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanBase,
} from "@automovie/interface";

import type { IHumanPlan } from "../action-preparation/IHumanPlan";
import { WALK_LANDING_EVENT } from "../walk-step-schedule/WALK_LANDING_EVENT";

/** Count landings on every leg and locate the last leg's closing step. */
export function measureHumanRoute(
  walks: readonly IHumanPlan[],
): IAutoMovieMotionHumanBase.IRouted {
  const last: IHumanPlan = walks.at(-1)!;
  let before: number = 0;
  let steps: number = 0;
  for (let i: number = 0; i < walks.length; ++i) {
    const walk: IHumanPlan = walks[i]!;
    if (i < walks.length - 1) before += walk.end;
    for (const event of walk.events)
      if (WALK_LANDING_EVENT.test(event.name)) ++steps;
  }
  const footfall: number | undefined = last.events.find(
    (event: IAutoMovieMotionEvent): boolean => event.name === "lastFootfall",
  )?.time;
  return {
    duration: before + last.end,
    steps,
    lastFootfall: before + (footfall ?? last.end),
    ...(walks.length > 1 ? { legs: walks.map((walk: IHumanPlan): number => walk.end) } : {}),
  };
}
