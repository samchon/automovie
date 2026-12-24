import type { IAutoMovieResolvedReads, IAutoMovieResolvedSchedule, IAutoMovieResolvedStaging } from "@automovie/interface";
import type { AutoMovieKinematicsHolderReading, AutoMovieKinematicsStretchOrder } from "@automovie/kinematics";

import type { IPasses } from "./IPasses";
import type { IPlayedWay } from "./IPlayedWay";

/** A staging whose moments have their seconds, with what follows from these alone. */
export interface ITimed {
  /** The services of this compilation. */
  readonly passes: IPasses;

  /** The staging. */
  readonly staging: IAutoMovieResolvedStaging;

  /** What each statement depends on. */
  readonly reads: IAutoMovieResolvedReads;

  /** The seconds of all moments and the phases between them. */
  readonly schedule: IAutoMovieResolvedSchedule;

  /** The declared ways over their time. */
  readonly ways: readonly IPlayedWay[];

  /** Who holds each body in each phase. */
  readonly holders: readonly AutoMovieKinematicsHolderReading.IHeld[];

  /** Which bodies are worked on together, and in which order. */
  readonly steps: readonly AutoMovieKinematicsStretchOrder.IStep[];

  /** Numbers of the statements whose movement lasts as short as a limit alone allows. */
  readonly hurried: readonly number[];

  /** What is played otherwise than declared at these times. Another plan of them begins without. */
  readonly told: readonly IPasses.IFinding[];
}
