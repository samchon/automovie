import type { IAutoMovieQuaternion } from "@automovie/interface";

import { FLIGHT_ROTATION_TWIST } from "./FLIGHT_ROTATION_TWIST";

export const FLIGHT_ROTATION_SIDEWAYS: IAutoMovieQuaternion = FLIGHT_ROTATION_TWIST(
  90,
);
