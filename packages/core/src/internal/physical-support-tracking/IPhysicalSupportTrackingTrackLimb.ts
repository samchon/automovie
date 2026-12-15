import type {
  IAutoMovieRigidTransform,
  IAutoMovieSamplePhysicalTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieCorePhysics } from "../../physics/dynamics/AutoMovieCorePhysics";
import type { IPhysicalSupportTrackingLimb } from "./IPhysicalSupportTrackingLimb";

/** One limb of the pattern with its endpoint's profile place; matchesFloor reads whether its surface at the goals meets the floor. */
export interface IPhysicalSupportTrackingTrackLimb {
  limb: IPhysicalSupportTrackingLimb;
  index: number;
  localPoint: IAutoMovieVector3 | undefined;
  point: (pose: IAutoMovieRigidTransform) => IAutoMovieVector3;
  accumulate: ReturnType<typeof AutoMovieCorePhysics.prepareAccumulatePhysicalMotorTorques>;
  matchesFloor: (
    goals: Readonly<Record<string, IAutoMovieSamplePhysicalTarget.IResult>>,
  ) => boolean;
}
