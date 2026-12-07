import type { IAutoMovieMotionHumanMartialArt } from "@automovie/interface";

import type { Kind2 } from "./Kind2";

/**
 * The linked phrases offered by the martial-art law.
 */
export type Kind = Exclude<IAutoMovieMotionHumanMartialArt.Kind, Kind2>;
