import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerMotion as Motion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IClosingDigit } from "./IClosingDigit";
import type { IClosingObstacle } from "./IClosingObstacle";

/** A hand taken off its arm, with the digits that close and the palm that they close on. */
export interface IClosingHand {
  readonly side: AutoMovieHumanSide;
  readonly digits: ReadonlyMap<Motion.IPowerDigit["digit"], IClosingDigit>;
  /** The solids of the palm. */
  readonly palm: IClosingObstacle;
  /** The knuckle of the middle finger, which the thumb closes towards. */
  readonly knuckle: IAutoMovieVector3;
  /** The farthest that a digit can be from the wrist, in metres. */
  readonly reach: number;
}
