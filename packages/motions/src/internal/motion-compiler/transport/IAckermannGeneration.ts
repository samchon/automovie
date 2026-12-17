import type {
  IAutoMovieMotionAckermannVehicleBinding,
  IAutoMovieMotionVehicleCourseBinding,
  IAutoMovieMotionVehicleDrive,
} from "@automovie/interface";

import type { IAckermannLayout } from "../../nonhuman-transport/driveAckermann-operations/IAckermannLayout";

/** A drive occurrence and the exact inputs that produced its readers. */
export interface IAckermannGeneration {
  readonly vehicle: IAutoMovieMotionAckermannVehicleBinding;
  readonly course: IAutoMovieMotionVehicleCourseBinding;
  readonly result: IAutoMovieMotionVehicleDrive.IResult<string>;
  readonly layout?: IAckermannLayout<string>;
  readonly fitted?: boolean;
}
