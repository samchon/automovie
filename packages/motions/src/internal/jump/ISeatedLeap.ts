import { AutoMovieCoreAir } from "@automovie/core";
import type {
  IAutoMovieMotionHumanFlightLeapt,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { ISeatedLeapCarry } from "./ISeatedLeapCarry";
import { prepareJumpLanding } from "./prepareJumpLanding";

export interface ISeatedLeap {
  measure: IAutoMovieMotionHumanFlightLeapt;
  entry: IAutoMovieMotionHumanPosture;
  approach: IAutoMovieMotionHumanPosture;
  geometry: ReturnType<ReturnType<typeof prepareJumpLanding>>;
  flight: ReturnType<typeof AutoMovieCoreAir.prepareProjectile>;
  carry?: ISeatedLeapCarry;
}
