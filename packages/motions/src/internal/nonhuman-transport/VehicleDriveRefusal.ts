import type {
  IAutoMovieMotionVehicleDrive,
  IAutoMovieResult,
} from "@automovie/interface";

/** Validation failure of vehicle authoring, shared by its preparation stages. */
export type VehicleDriveRefusal =
  IAutoMovieResult.IFailure<null, IAutoMovieMotionVehicleDrive.IError>;
