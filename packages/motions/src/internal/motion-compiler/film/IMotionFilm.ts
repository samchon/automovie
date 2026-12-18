import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPerformance,
} from "@automovie/interface";

import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import type { IHumanSimulationReading } from "../../simulation-playback/IHumanSimulationReading";

/** A prepared film, which its playback reads. */
export interface IMotionFilm {
  /** The authored input. A continuation rebuilds from it. */
  readonly input: IAutoMovieMotionHumanPerformance.IInput;

  /** The placed actions, props and entities. */
  readonly state: IHumanPerformanceState;

  /** The simulated windows laid over the film, in bake order. */
  readonly windows: readonly IHumanSimulationReading[];

  /** What the film could not realize or realized with a warning. */
  readonly diagnostics: readonly IAutoMovieMotionError[];
}
