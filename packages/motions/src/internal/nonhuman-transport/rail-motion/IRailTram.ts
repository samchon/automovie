import type { IRailCar } from "./IRailCar";
import type { IRailTrip } from "./IRailTrip";

/** A tram trip for one vehicle spanning two track reference points. */
export interface IRailTram<Link extends string> extends IRailTrip {
  /** The tram car. Its trailing gap has no effect. */
  car: IRailCar<Link>;
}
