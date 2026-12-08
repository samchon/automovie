import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";

import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import { prepareHumanObjectActiveTravel } from "./prepareHumanObjectActiveTravel";

/** Read a prop's latest travel per coupled degree, starting other degrees at rest. */
export function prepareHumanObjectState(
  self: IHumanPerformanceState,
  prop: IAutoMovieMotionHumanProp,
): (t: number) => Record<string, number> {
  const travel: IAutoMovieMotionHumanPerformanceState.IPropState["travel"] =
    prepareHumanObjectActiveTravel(self, prop);
  return (t: number): Record<string, number> => travel(t) ?? {};
}
