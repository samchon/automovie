import type { IAutoMovieMotionVehicleDrive } from "../entity/vehicle/IAutoMovieMotionVehicleDrive";

/** Film-time trajectory, optional surface reader and slip windows. */
export interface IAutoMovieMotionVehicleCourseBinding {
  /** The input category. */
  readonly type: "vehicleCourse";

  /** Name in the binding environment. */
  readonly name: string;

  /** Finite revision. Advance it whenever the trajectory or its inputs change. */
  readonly generation: number;

  /**
   * Keep trajectory methods, the data they read and the slip windows stable
   * for the lifetime of their readers. A supplied surface stays live.
   */
  readonly value: Pick<IAutoMovieMotionVehicleDrive.IProps<string>, "trajectory" | "surface" | "slips">;
}
