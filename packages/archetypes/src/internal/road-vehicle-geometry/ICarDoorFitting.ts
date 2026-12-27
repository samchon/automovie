import type { ICarGroup } from "./ICarGroup";

/** What one fitting adds to a car door. */
export interface ICarDoorFitting
  extends
    Required<Omit<ICarGroup, "couplings" | "fits">>,
    Pick<ICarGroup, "fits"> {
  /** The parts that swing with the door and move no further. */
  fixed: readonly string[];
}
