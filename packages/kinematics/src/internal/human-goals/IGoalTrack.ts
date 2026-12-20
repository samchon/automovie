import type {
  AutoMovieHumanLimb,
  IAutoMovieCompilerFinding,
  IAutoMovieHumanLimbGoal,
  IAutoMoviePerformanceReader as Reader,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
} from "@automovie/interface";

export interface IGoalTrack {
  /** The arm is free before and after one held frame on its own body. */
  readonly freeArm?: {
    /** The held target is fixed in world coordinates. */
    readonly fixed?: boolean;
    readonly arrival: number;
    readonly release: number;
    base(instant: Reader.IInstant): Reader.ISubject | undefined;
  };
  /** An unconstrained pickup can travel between two admitted joint poses. */
  pickup?(second: number, pose: IAutoMoviePose, root: Reader.ISubject["root"]): {
    pose: IAutoMoviePose; bones: IAutoMovieResolvedBones; goal: IAutoMovieHumanLimbGoal;
  };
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
