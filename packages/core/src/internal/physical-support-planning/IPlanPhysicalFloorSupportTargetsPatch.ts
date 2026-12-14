import type { IAutoMovieRigidTransform } from "@automovie/interface";

export interface IPlanPhysicalFloorSupportTargetsPatch {
  bone: string;
  bounds: readonly ((pose: IAutoMovieRigidTransform) => number)[] | undefined;
}
