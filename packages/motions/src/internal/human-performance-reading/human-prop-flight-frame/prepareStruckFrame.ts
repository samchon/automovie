import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreRigidTransform,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanPropFlight,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import { prepareHumanPerformanceBones } from "../prepareHumanPerformanceBones";
import { prepareHumanPerformanceProp } from "../prepareHumanPerformanceProp";

/**
 * The world frame of what a flight struck at a second: a bone's, a prop's, or
 * none for the floor.
 */
export function prepareStruckFrame(
  self: IHumanPerformanceState,
  struck: IAutoMovieMotionHumanPropFlight.IStruck,
): (t: number) => IAutoMovieRigidTransform | undefined {
  switch (struck.kind) {
    case "person": {
      const index: number = AutoMovieCoreBoneIndex[struck.bone];
      const shown: ReturnType<typeof prepareHumanPerformanceBones> =
        prepareHumanPerformanceBones(self, struck.subject);
      return (t: number): IAutoMovieRigidTransform =>
        AutoMovieCoreRigidTransform.bone(shown(t)[index]!);
    }
    case "prop":
      return prepareHumanPerformanceProp(self, struck.subject);
    case "ground":
      return (): undefined => undefined;
  }
}
