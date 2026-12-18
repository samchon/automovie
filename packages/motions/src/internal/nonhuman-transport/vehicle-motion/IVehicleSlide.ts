import type {
  IAutoMovieMotionVehicleDrive,
  IAutoMovieVehicleAckermann,
} from "@automovie/interface";

/** A car and the path interval on which it slides. */
export interface IVehicleSlide<
  Link extends string,
> extends Omit<IAutoMovieMotionVehicleDrive.IProps<Link>, "vehicle" | "slips"> {
  /** The steered car and its wheel links. */
  vehicle: IAutoMovieVehicleAckermann<Link>;
  /** The entry and exit stations, chassis angle, ramps and tyre data. */
  slide: Omit<IAutoMovieMotionVehicleDrive.ISlip, "handbrake">;
}
