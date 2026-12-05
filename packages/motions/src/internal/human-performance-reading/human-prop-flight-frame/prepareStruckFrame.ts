import { AutoMovieEngineBoneIndex, AutoMovieEngineRigidTransform } from "@automovie/engine";
import type { IAutoMovieMotionHumanPerformanceState, IAutoMovieMotionHumanPropFlight, IAutoMovieRigidTransform } from "@automovie/interface";
import { prepareHumanPerformanceBones } from "../prepareHumanPerformanceBones";
import { prepareHumanPerformanceProp } from "../prepareHumanPerformanceProp";

/**
 * The world frame of what a flight struck at a second: a bone's, a prop's, or
 * none for the floor.
 */
export function prepareStruckFrame(
  self: IAutoMovieMotionHumanPerformanceState,
  struck: IAutoMovieMotionHumanPropFlight.IStruck,
): (t: number) => IAutoMovieRigidTransform | undefined {
  switch (struck.kind) {
    case "person": {
      const index: number = AutoMovieEngineBoneIndex[struck.bone];
      const shown: ReturnType<typeof prepareHumanPerformanceBones> =
        prepareHumanPerformanceBones(self, struck.subject);
      return (t: number): IAutoMovieRigidTransform =>
        AutoMovieEngineRigidTransform.bone(shown(t)[index]!);
    }
    case "prop":
      return prepareHumanPerformanceProp(self, struck.subject);
    case "ground":
      return (): undefined => undefined;
  }
}
