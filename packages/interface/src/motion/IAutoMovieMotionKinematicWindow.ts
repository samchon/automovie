import type { IAutoMoviePerformanceModeKinematic } from "../physics";
import type { IAutoMovieMotionHumanSimulationWindow } from "./human/performance/IAutoMovieMotionHumanSimulationWindow";

/** Evaluate authored motion and geometric contacts without integrating bodies. */
export interface IAutoMovieMotionKinematicWindow
  extends Readonly<IAutoMoviePerformanceModeKinematic>,
    Pick<IAutoMovieMotionHumanSimulationWindow, "start" | "end"> {
  readonly step?: never;
  readonly world?: never;
  readonly subjects?: never;
  readonly released?: never;
}
