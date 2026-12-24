import type { IAutoMoviePerformanceModeExaggerated } from "../physics";
import type { IAutoMovieMotionHumanSimulationWindow } from "./human/performance/IAutoMovieMotionHumanSimulationWindow";

/**
 * Apply the declared physical multipliers and retain the author's reason.
 *
 * @todo Waits for the engine to publish, for the identifier of any entity, one
 *   compiled motion of joint tracks, contacts, attachments and events. Then
 *   that one record replaces this type.
 */
export interface IAutoMovieMotionExaggeratedWindow
  extends
    Readonly<IAutoMoviePerformanceModeExaggerated>,
    IAutoMovieMotionHumanSimulationWindow {}
