import type { IAutoMoviePerformanceModeExaggerated } from "../physics";
import type { IAutoMovieMotionHumanSimulationWindow } from "./human/performance/IAutoMovieMotionHumanSimulationWindow";

/** Apply the declared physical multipliers and retain the author's reason. */
export interface IAutoMovieMotionExaggeratedWindow
  extends Readonly<IAutoMoviePerformanceModeExaggerated>,
    IAutoMovieMotionHumanSimulationWindow {}
