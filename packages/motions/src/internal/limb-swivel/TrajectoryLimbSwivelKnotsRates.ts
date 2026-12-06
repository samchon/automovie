import type { AutoMovieHumanLimb } from "@automovie/interface";

import type { ITrajectoryLimbSwivelKnotsRate } from "./ITrajectoryLimbSwivelKnotsRate";

/**
 * Each limb's rate at one knot; absent where the limb has no run there.
 */
export type TrajectoryLimbSwivelKnotsRates = Readonly<
  Partial<Record<AutoMovieHumanLimb, ITrajectoryLimbSwivelKnotsRate>>
>;
