import type {
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";

import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import { prepareHumanObjectState } from "./prepareHumanObjectState";

/** Pose a prop's declared model at its travel state on the film clock. */
export function prepareHumanObjectPose(
  self: IHumanPerformanceState,
  prop: IAutoMovieMotionHumanProp,
): (t: number) => IAutoMovieMotionHumanProp.IPosed {
  const state: (t: number) => Record<string, number> = prepareHumanObjectState(
    self,
    prop,
  );
  return (t: number): IAutoMovieMotionHumanProp.IPosed =>
    prop.articulate!(state(t));
}
