import type {
  IAutoMovieMotionTrajectory,
  IAutoMovieMotionVehicleDrive,
  IAutoMovieVehicleAckermann,
} from "@automovie/interface";

import type { IAckermannLayout } from "./driveAckermann-operations/IAckermannLayout";
import type { IAckermannRide } from "./driveAckermann-operations/IAckermannRide";
import { prepareAckermannRide } from "./driveAckermann-operations/prepareAckermannRide";
import { prepareVehicleSlides } from "./prepareVehicleSlides";
import type { VehicleDriveRefusal } from "./VehicleDriveRefusal";
import { admitVehicleLock, admitVehicleSteps } from "./vehicleAdmission";

/**
 * A car on a trajectory: its steered column and knuckles, rolling wheels, a body
 * fitted on its tyres and sprung under its acceleration, and pedals pressed by
 * the acceleration the driver asks for.
 *
 * The column is the bicycle model's Ackermann angle times the steering ratio;
 * uncoupled knuckles take their own wheel's angle and coupled ones are left to
 * their coupling. The driver asks for the speed's gain plus the road load
 * (SAE J1263's coast-down model), so the accelerator holds a speed, a loss
 * within the road load is a lift-off with both pedals released, and the brake
 * answers only a loss beyond it. Standing still, each pedal takes its hold.
 */
export function driveAckermann<Link extends string>(
  props: IAutoMovieMotionVehicleDrive.IProps<Link>,
  vehicle: IAutoMovieVehicleAckermann<Link>,
  previous?: IAckermannLayout<Link>,
): IAckermannRide<Link> | VehicleDriveRefusal {
  const trajectory: IAutoMovieMotionTrajectory.IPlan = props.trajectory;
  const errors: IAutoMovieMotionVehicleDrive.IError[] = [
    ...(admitVehicleLock(vehicle, trajectory)?.errors ?? []),
    ...(admitVehicleSteps(trajectory)?.errors ?? []),
  ];
  if (errors.length > 0) return { success: false, value: null, errors };
  const slides: ReturnType<typeof prepareVehicleSlides> = props.slips?.length
    ? prepareVehicleSlides(vehicle, trajectory, props.slips)
    : undefined;
  if (slides && "success" in slides) return slides;
  return prepareAckermannRide(props, vehicle, trajectory, slides, previous);
}
