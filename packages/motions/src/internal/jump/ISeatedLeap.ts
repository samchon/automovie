import { AutoMovieEngineAir } from "@automovie/engine";
import type { IAutoMovieMotionHumanFlightLeapt, IAutoMovieMotionHumanPosture } from "@automovie/interface";
import { prepareJumpLanding } from "./prepareJumpLanding";
import type { ISeatedLeapCarry } from "./ISeatedLeapCarry";

export interface ISeatedLeap {
  measure: IAutoMovieMotionHumanFlightLeapt;
  entry: IAutoMovieMotionHumanPosture;
  approach: IAutoMovieMotionHumanPosture;
  geometry: ReturnType<ReturnType<typeof prepareJumpLanding>>;
  flight: ReturnType<typeof AutoMovieEngineAir.prepareProjectile>;
  carry?: ISeatedLeapCarry;
}
