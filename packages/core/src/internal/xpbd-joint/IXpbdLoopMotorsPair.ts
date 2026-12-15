import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";

/**
 * The two bodies of a joint with their anchors' world arms.
 */
export interface IXpbdLoopMotorsPair {
  parent: AutoMovieCoreXpbdBody;
  child: AutoMovieCoreXpbdBody;
  armP: IAutoMovieVector3;
  armC: IAutoMovieVector3;
}
