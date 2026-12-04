import type {
  IAutoMovieMotionCycle,
  IAutoMovieMotionTrajectory,
  IAutoMovieTransform,
} from "@automovie/interface";
import type { IVehicleRollSample, IPreparedVehicleRoll } from "../vehicleRoll";
import type { ISpin } from "./ISpin";

/* The prepared wheels. */
export interface IPreparedVehicleWheels<Link extends string> {
  /* The vehicle's link frames at rest, in the root frame, in the rig's order. */
  frames: readonly (IAutoMovieTransform | undefined)[];

  /* One sample for all the wheels and the crank driven by a wheel. */
  sample(
    t: number,
    state: IAutoMovieMotionTrajectory.IState,
  ): IVehicleRollSample | undefined;

  /* Each wheel's spin value at the shared sample, in degrees. */
  spins(sample: IVehicleRollSample | undefined): ISpin<Link>[];

  /* The signed roll of the wheel named by a link. */
  roll(link: Link): IPreparedVehicleRoll;

  /* One spin cycle per wheel, named `spin:<link>`. */
  cycles: IAutoMovieMotionCycle[];
}
