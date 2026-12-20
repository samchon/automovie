import type { IAutoMoviePerformanceModeSimulated } from "../physics";
import type { IAutoMovieMotionHumanSimulationWindow } from "./human/performance/IAutoMovieMotionHumanSimulationWindow";

/** Apply bounded tracking and solver contacts over this film interval. */
export interface IAutoMovieMotionSimulatedWindow
  extends Readonly<IAutoMoviePerformanceModeSimulated>,
    IAutoMovieMotionHumanSimulationWindow {}
