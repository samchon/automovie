import type { AutoMovieArchetypeCar } from "../../models/vehicles/land/AutoMovieArchetypeCar";
import { CAR_TRANSIT_NOSE } from "./CAR_TRANSIT_NOSE";

/**
 * The Transit Custom L1's read figures, the L2's load length being derived from
 * them: Ford's specification, p. 3.
 */
export const CAR_TRANSIT_L1: Readonly<
  Pick<
    Record<AutoMovieArchetypeCar.Dimension, number>,
    | "length"
    | "width"
    | "wheelbase"
    | "frontOverhang"
    | "mass"
    | "loadLength"
    | "rearWheelhouse"
  >
> = {
  length: 5.05,
  width: 2.032,
  wheelbase: 3.1,
  frontOverhang: CAR_TRANSIT_NOSE,
  mass: 1892,
  loadLength: 2.394,
  // The load space is 1,392 mm wide between the wheelhouses.
  rearWheelhouse: (2.032 - 1.392) / 2,
};
