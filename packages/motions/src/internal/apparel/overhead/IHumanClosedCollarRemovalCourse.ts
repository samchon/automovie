import type {
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

interface IRemovalCourse {
  target: IAutoMovieMotionFrameTargetSite;
  handle: IAutoMovieVector3;
  seated: IAutoMovieRigidTransform;
  raised: IAutoMovieRigidTransform;
  shapes: readonly IAutoMoviePhysicalShape[];
  colliders: readonly IAutoMovieMotionHumanColliders.IPlaced[];
}

export type { IRemovalCourse as IHumanClosedCollarRemovalCourse };
