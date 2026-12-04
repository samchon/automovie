import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { HumanPerformanceTether } from "../../perform/internal/HumanPerformanceTether";

/** Bind a declared prop's frame to the lines that can pull it. */
export function prepareHumanPerformancePropDisplay(
  self: IAutoMovieMotionHumanPerformanceState,
  state: IAutoMovieMotionHumanPerformanceState.IPropState,
): IAutoMovieMotionHumanPerformanceState.IPropDisplay {
  const tied: ReturnType<typeof HumanPerformanceTether.preparePull> =
    HumanPerformanceTether.preparePull(self, state);
  if (tied.refuse !== undefined)
    return { frame: tied.refuse, refuse: tied.refuse };
  return {
    frame: (t, own, path, carrierBones): IAutoMovieRigidTransform => {
      const visits = path ?? [];
      return tied.apply(
        t,
        state.frame(t, own, visits, carrierBones),
        own,
        visits,
      );
    },
  };
}
