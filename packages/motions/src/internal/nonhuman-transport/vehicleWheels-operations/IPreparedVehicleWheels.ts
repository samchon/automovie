import type {
  IAutoMovieMotionCycle,
  IAutoMovieMotionTrajectory,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { IPreparedVehicleRoll, IVehicleRollSample } from "../vehicleRoll";
import type { ISpin } from "./ISpin";

/** The prepared wheels. */
export interface IPreparedVehicleWheels<Link extends string> {
  /** Wheel travel follows chassis progress without slip or cornering. */
  straight: boolean;
  /** The vehicle's link frames at rest, in the root frame, in the rig's order. */
  frames: readonly (IAutoMovieTransform | undefined)[];

  /** One sample for all the wheels and the crank driven by a wheel. */
  sample(
    t: number,
    state: IAutoMovieMotionTrajectory.IState,
  ): IVehicleRollSample | undefined;

  /** Read wheel angles and retain the requested wheel's signed distance. */
  spins(sample: IVehicleRollSample | undefined, driven?: Link): ISpin<Link>[];

  /** The signed roll of the wheel named by a link. */
  roll(link: Link): IPreparedVehicleRoll;

  /** One spin cycle per wheel, named `spin:<link>`. */
  cycles: IAutoMovieMotionCycle[];
}
