import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** One declared floor witness and its minimum clearance, in metres. */
export interface IPhysicalSupportTrackingFloorPoint {
  bone: string;
  point: (pose: IAutoMovieRigidTransform) => IAutoMovieVector3;
  minimum: number;
}
