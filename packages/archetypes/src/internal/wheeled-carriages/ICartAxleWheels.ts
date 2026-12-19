import type {
  IAutoMovieVector3,
  IAutoMovieVehicle,
} from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";

/** One axle of a towed cart: its pivot and the wheels that run on it. */
export interface ICartAxleWheels {
  /** The axle's centre in the cart's model space, metres. */
  axle: IAutoMovieVector3;

  /** The two road wheels on the axle, left before right. */
  wheels: IAutoMovieVehicle.IWheel<AutoMovieArchetypeCart.Affordance>[];
}
