import type { IAutoMovieMotionHumanPhases } from "@automovie/interface";

/** One station of an aided walk on its clock. */
export interface IAidStation {
  /** The station's phases, in order. */
  phases: readonly IAutoMovieMotionHumanPhases.IPhase[];

  /** The aid leaves the floor, which opens the station. */
  lift: string;

  /** The aid lands. */
  plant: string;

  /** The leading foot leaves. */
  lead: string;

  /** The leading foot lands and the trailing one leaves. */
  trail: string;

  /** The trailing foot lands and the walker rests; none without a pause. */
  rest: string | undefined;
}
