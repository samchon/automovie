import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { IReadings } from "./IReadings";

/** A branch's premise, from its rotation and its readings. */
export type IPremised = (
  upper: (swivel: number) => IAutoMovieQuaternion,
  readings: IReadings,
) => boolean;
