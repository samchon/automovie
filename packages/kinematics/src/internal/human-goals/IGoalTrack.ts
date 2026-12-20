import type {
  AutoMovieHumanLimb,
  IAutoMovieCompilerFinding,
  IAutoMovieHumanLimbGoal,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

export interface IGoalTrack {
  /** A second grip reads the displayed pose of the hand carrying the prop. */
  readonly follows?: AutoMovieHumanLimb;
  /** End of explicit transport. Only its trailing carry may yield to a held reach. */
  readonly transport?: { readonly prop: string; readonly stop: number };
  /** Release whose incoming derivative requires an interior, unclamped fit. */
  readonly regularAt?: number;
  readonly held?: string;
  readonly performer: string;
  readonly action: string;
  readonly limb: AutoMovieHumanLimb;
  readonly start: number;
  readonly end: number;
  at(
    instant: Reader.IInstant,
    owner: Reader.ISubject,
  ): IAutoMovieResult<IAutoMovieHumanLimbGoal | null, IAutoMovieCompilerFinding, null>;
}
