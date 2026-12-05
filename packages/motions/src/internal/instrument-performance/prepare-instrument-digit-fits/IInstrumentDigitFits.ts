import type { IAutoMovieMotionHumanDefault, IAutoMoviePose, IAutoMovieMotionHumanHand, IAutoMovieVector3, AutoMovieHumanDigit, IAutoMovieMotionHumanPreparedJoint } from "@automovie/interface";

import type { Goals as PrepareInstrumentDigitFitsGoals } from "./Goals";
import type { IDigitMiss as IPrepareInstrumentDigitFitsDigitMiss } from "./IDigitMiss";

/** The prepared fit of a hand's digits to their requested contact points. */
export interface IInstrumentDigitFits {
  defaults: readonly IAutoMovieMotionHumanDefault.IUse[];
  offsets(pose: IAutoMoviePose): ReadonlyMap<IAutoMovieMotionHumanHand.DigitSurface, IAutoMovieVector3>;
  misses(pose: IAutoMoviePose, goals: PrepareInstrumentDigitFitsGoals): readonly IPrepareInstrumentDigitFitsDigitMiss[];
  preparePointFit(): (pose: IAutoMoviePose, goals: PrepareInstrumentDigitFitsGoals, misses: readonly IPrepareInstrumentDigitFitsDigitMiss[]) => IAutoMoviePose;
  verify(
    pose: IAutoMoviePose,
    at: number,
    goals: PrepareInstrumentDigitFitsGoals,
    axis: (digit: AutoMovieHumanDigit) => string,
  ): void;
  certify(
    tracks: readonly IAutoMovieMotionHumanPreparedJoint[],
    poses: readonly IAutoMoviePose[],
    start: number,
    end: number,
  ): void;
}
