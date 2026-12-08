import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";

/**
 * The two bodies of a joint with their anchors' world arms.
 */
export interface IXpbdLoopMotorsPair {
  parent: AutoMovieEngineXpbdBody;
  child: AutoMovieEngineXpbdBody;
  armP: IAutoMovieVector3;
  armC: IAutoMovieVector3;
}
