import type { IRailCar } from "./IRailCar";
import type { IRailTrip } from "./IRailTrip";

/** A train's track, motion and consist ordered from head to tail. */
export interface IRailTrain<Link extends string> extends IRailTrip {
  /** The cars, from the lead vehicle to the last one. */
  cars: readonly IRailCar<Link>[];
}
