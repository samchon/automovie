import type {
  AutoMovieHumanSide,
  IAutoMovieVector3,
  IAutoMovieCompilerMotion as Motion,
} from "@automovie/interface";

import type { IJoiningDigit } from "./IJoiningDigit";
import type { IJoiningObstacle } from "./IJoiningObstacle";

/** A hand taken off its arm, with the digits that close and the palm that they close on. */
export interface IJoiningHand {
  readonly side: AutoMovieHumanSide;
  readonly digits: ReadonlyMap<Motion.IPowerDigit["digit"], IJoiningDigit>;
  /** The solids of the palm. */
  readonly palm: IJoiningObstacle;
  /** The knuckle of the middle finger, which the thumb closes towards. */
  readonly knuckle: IAutoMovieVector3;
}
