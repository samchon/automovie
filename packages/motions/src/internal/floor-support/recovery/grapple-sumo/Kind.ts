import type { IAutoMovieMotionHumanGrapple } from "@automovie/interface";

import type { Kind2 } from "./Kind2";

/**
 * The sumo scenes.
 */
export type Kind = Extract<IAutoMovieMotionHumanGrapple.Kind, Kind2>;
