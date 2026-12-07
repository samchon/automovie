import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";

import { findHumanProp } from "../action-placement";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";

/** Bind the placed prop once and read with its current travel evaluator. */
export function prepareHumanObjectActiveTravel(
  self: IHumanPerformanceState,
  prop: IAutoMovieMotionHumanProp,
): IAutoMovieMotionHumanPerformanceState.IPropState["travel"] {
  const state: IAutoMovieMotionHumanPerformanceState.IPropState | undefined =
    findHumanProp(self, prop.subject);
  return state === undefined
    ? (): undefined => undefined
    : (t: number): Record<string, number> | undefined => state.travel(t);
}
