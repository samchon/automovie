import type { ICarGroup } from "./ICarGroup";

/** What one fitting adds to a car door. */
export interface ICarDoorFitting extends Required<ICarGroup> {
  /** The parts that swing with the door and move no further. */
  fixed: readonly string[];
}
