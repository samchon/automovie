import type { IAutoMoviePerformanceModeSimulated } from "../physics";
import type { IAutoMovieMotionHumanSimulationWindow } from "./human/performance/IAutoMovieMotionHumanSimulationWindow";

/**
 * Apply bounded tracking and solver contacts over this film interval.
 *
 * @todo Waits for the engine to publish, for the identifier of any entity, one
 *   compiled motion of joint tracks, contacts, attachments and events. Then
 *   that one record replaces this type.
 */
export interface IAutoMovieMotionSimulatedWindow
  extends
    Readonly<IAutoMoviePerformanceModeSimulated>,
    IAutoMovieMotionHumanSimulationWindow {}
