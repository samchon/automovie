import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanWalkSteps,
} from "@automovie/interface";

import { walkWindowsEvents } from "../walk-cadence/walkWindowsEvents";
import type { IWalkWindows as IWindows } from "./IWalkWindows";
import type { WalkWindowsReadStance as ReadStance } from "./WalkWindowsReadStance";
import { walkWindowsStance as prepareStance } from "./walkWindowsStance";

/**
 * The events and contact windows of a gait's footstep plan.
 * @param steps The gait's footstep plan.
 * @returns The plan's named instants and its stances' windows, in the stances'
 * order, as shares of the plan's duration.
 */
export function walkWindows(
  steps: IAutoMovieMotionHumanWalkSteps.IPlan,
): IWindows {
  const left: ReadStance = prepareStance(steps, "left");
  const right: ReadStance = prepareStance(steps, "right");
  const events: IAutoMovieMotionEvent[] = walkWindowsEvents(steps);
  return {
    events,
    contacts: steps.stances.flatMap(
      (stance): IAutoMovieMotionHumanContactWindow[] =>
        (stance.side === "left" ? left : right)(stance.start, stance.end),
    ),
  };
}
