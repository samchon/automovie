import type { IAutoMovieDeclaration, IAutoMovieError, IAutoMovieStagingCompilation } from "@automovie/interface";

import type { IPlaygroundTimeline } from "../../playground/structures/IPlaygroundTimeline";
import type { ITakeVerdict } from "./ITakeVerdict";

/** A compiled composition: its motion, what is drawn for it, and how it is judged. */
export interface IStagedTake {
  /** The motion and its report. */
  readonly compilation: IAutoMovieStagingCompilation;

  /** The models and persons that are drawn, each for the bodies whose rigs name it. */
  readonly declarations: readonly IAutoMovieDeclaration[];

  /** The acts on the clock of the motion. */
  readonly timeline: IPlaygroundTimeline;

  /** Whether everything that the composition demands was met. */
  readonly verdict: ITakeVerdict;

  /** What is wrong with bodies, acts and statements, though the motion can be played. */
  readonly findings: readonly IAutoMovieError[];

  /** The bodies and acts that are missing because of a finding. */
  readonly omitted: readonly string[];
}
