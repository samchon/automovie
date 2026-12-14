import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** One patch shape, its segment and how deep it may compress, in metres. */
export interface IPhysicalSupportTrackingFloorShape {
  bone: string;
  lowest: (pose: IAutoMovieRigidTransform) => number;
  compression: number;
}
