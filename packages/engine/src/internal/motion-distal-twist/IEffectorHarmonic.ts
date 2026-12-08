import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { IHarmonic } from "./IHarmonic";

/** Read a harmonic in a fixed or placed lower-to-effector frame. */
export type IEffectorHarmonic = (placed?: IAutoMovieQuaternion) => IHarmonic;
