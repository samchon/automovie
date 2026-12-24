import type { IAutoMoviePerformanceModeKinematic } from "../physics";
import type { IAutoMovieMotionHumanSimulationWindow } from "./human/performance/IAutoMovieMotionHumanSimulationWindow";

/**
 * Evaluate authored motion and geometric contacts without integrating bodies.
 *
 * @todo Waits for the engine to publish, for the identifier of any entity, one
 *   compiled motion of joint tracks, contacts, attachments and events. Then
 *   that one record replaces this type.
 */
export interface IAutoMovieMotionKinematicWindow
  extends
    Readonly<IAutoMoviePerformanceModeKinematic>,
    Pick<IAutoMovieMotionHumanSimulationWindow, "start" | "end"> {
  readonly step?: never;
  readonly world?: never;
  readonly subjects?: never;
  readonly released?: never;
}
