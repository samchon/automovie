import { AutoMovieCoreAir } from "@automovie/core";
import type {
  IAutoMovieMotionHumanFlightLeapt,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareJumpLanding } from "../../../jump/prepareJumpLanding";
import type { ISeatedLeapCarry } from "./ISeatedLeapCarry";

/** A leap from a carrying seat: its measure, postures, landing geometry and flight. */
export interface ISeatedLeap {
  measure: IAutoMovieMotionHumanFlightLeapt;
  entry: IAutoMovieMotionHumanPosture;
  approach: IAutoMovieMotionHumanPosture;
  geometry: ReturnType<ReturnType<typeof prepareJumpLanding>>;
  flight: ReturnType<typeof AutoMovieCoreAir.prepareProjectile>;
  carry?: ISeatedLeapCarry;
}
