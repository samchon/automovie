import type { IAutoMovieMotionHumanPropFlight } from "@automovie/interface";

import type { IApproach as IHumanPropCatchHandsApproach } from "../../prop-interception/human-prop-catch-hands/IApproach";

/**
 * A prop's flights through a film second, without the reserved hands.
 */
export type Flights = (
  through?: number,
  reserved?: readonly IHumanPropCatchHandsApproach[],
) => readonly IAutoMovieMotionHumanPropFlight.IFlight[];
