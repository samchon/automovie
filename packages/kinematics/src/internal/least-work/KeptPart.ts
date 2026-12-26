import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IPartFaults } from "./IPartFaults";

/**
 * Gives the answer of the last look over a part of the time of a requirement, or `null` where it has to be
 * tested. The parts are asked in their order of time.
 */
export type KeptPart = (part: IAutoMovieMotionInterval) => IPartFaults | null;
