import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { FeetRaised } from "./FeetRaised";

/**
 * A direct read of both heel placements from the authored hip positions.
 */
export type HeelReader = (posture: IAutoMovieMotionHumanPosture) => FeetRaised;
