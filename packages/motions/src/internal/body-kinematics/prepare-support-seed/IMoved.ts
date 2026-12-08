import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IEffector } from "./IEffector";

/**
 * An effector and how far it lies from its target, world metres.
 */
export interface IMoved {
  effector: IEffector;
  correction: IAutoMovieVector3;
}
