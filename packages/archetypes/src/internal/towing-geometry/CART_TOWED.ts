import type { IAutoMovieModelVehicle } from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";

/**
 * A drawn carrier's coupling and running gear: the two wheels of a
 * two-wheeler, or a four-wheeler's rear axle and its front axle, which turns on
 * `frontAxle` and carries the pole on `drawbarPitch`.
 */
export const CART_TOWED: IAutoMovieModelVehicle.ITowed<AutoMovieArchetypeCart.Affordance> =
  {
    type: "towed",
    coupling: "coupling",
    wheels: ["leftSpin", "rightSpin"],
    steered: {
      turn: "frontAxle",
      pitch: "drawbarPitch",
      front: ["frontLeftSpin", "frontRightSpin"],
      rear: ["rearLeftSpin", "rearRightSpin"],
    },
  };
