import type { IAutoMoviePerformanceMode } from "../../../physics/IAutoMoviePerformanceMode";
import type { IAutoMoviePhysicalSimulation } from "../../../physics/IAutoMoviePhysicalSimulation";
import type { IAutoMovieMotionHumanSimulationWindow } from "./IAutoMovieMotionHumanSimulationWindow";

/**
 * The completed simulation of one performance window.
 *
 * Local second zero is the window's `start` on the film clock, and
 * its bodies are the window's subjects under their subject ids. Its
 * `cache.identity` is the digest of every sampled input, so two bakes of the
 * same window agree on it, and its frames are the solved states read for the
 * displayed poses inside the window.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanSimulation {
  /** The window as asked. */
  window: IAutoMovieMotionHumanSimulationWindow;

  /** The physical policy every body of the window takes. */
  mode: IAutoMoviePerformanceMode;

  /** The engine's completed simulation, on the window's local clock. */
  simulation: IAutoMoviePhysicalSimulation;
}
