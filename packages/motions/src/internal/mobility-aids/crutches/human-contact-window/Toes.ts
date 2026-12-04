import type { IAutoMovieVector3 } from "@automovie/interface";

import type { Foot as HumanContactWindowFoot } from "./Foot";

/**
 * Both feet's toe joints, metres.
 */
export type Toes = Readonly<Record<HumanContactWindowFoot, IAutoMovieVector3>>;
