import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieCompilerFinding,
  IAutoMovieHumanLimbGoal,
  IAutoMoviePerformanceReader as Reader,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IBodyTerms } from "../body-solve/IBodyTerms";

export interface IGoalTrack {
  /** The arm is free outside the stated contact spans. */
  readonly freeArm?: {
    /** The held target is fixed in world coordinates. */
    readonly fixed?: boolean;
    /** Interpolate the fitted clavicle along with the arm. */
    readonly collar?: boolean;
    /** Open the thumb web as the palm approaches an arm. */
    readonly thumb?: boolean;
    /** Additional digit bones interpolated smoothly across the free approach. */
    readonly digits?: ReadonlySet<AutoMovieHumanoidBone>;
    /** Keep the paired wrists on their shared spatial approach near a clasp. */
    readonly clasp?: boolean;
    /** Enter from and return to the preceding hold on the same arm. */
    readonly guard?: boolean;
    /** Further contacts separated by unconstrained reaches, in film seconds. */
    readonly stages?: readonly { readonly start: number; readonly end: number }[];
    readonly arrival: number;
    readonly release: number;
    base(instant: Reader.IInstant): Reader.ISubject | undefined;
  };
  /** An unconstrained pickup can travel between two admitted joint poses. */
  pickup?(second: number, pose: IAutoMoviePose, root: Reader.ISubject["root"]): {
    pose: IAutoMoviePose; bones: IAutoMovieResolvedBones; goal: IAutoMovieHumanLimbGoal;
  };
  /** When true, `pickup` owns its left limit at `end` (e.g., joint-space carry closure). */
  readonly keepPickupEnd?: boolean;
  /** A second grip reads the displayed pose of the hand carrying the prop. */
  readonly follows?: AutoMovieHumanLimb;
  /** Resolve a follower grip's fixed local attachment once from the live lead arm poses. */
  resolveFollow?(leadAt: (instant: Reader.IInstant) => Reader.ISubject | undefined): void;
  /** An extended reach solves the shoulder girdle as well as the arm. */
  readonly bearing?: boolean;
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
  /** The performer before any goal, which a following grip reads its leading hand on. */
  base?(instant: Reader.IInstant): Reader.ISubject | undefined;
  /** The terms on which the limb keeps its goal at an instant, for the whole body to choose within. */
  terms?(instant: Reader.IInstant): IBodyTerms | null;
  /** Check material constraints after all simultaneous limb fits. */
  checkFit?(instant: Reader.IInstant, subject: Reader.ISubject): readonly IAutoMovieCompilerFinding[] | undefined;
  at(
    instant: Reader.IInstant,
    owner: Reader.ISubject,
  ): IAutoMovieResult<(IAutoMovieHumanLimbGoal & {
    readonly fitted?: { pose: IAutoMoviePose; bones: IAutoMovieResolvedBones };
  }) | null, IAutoMovieCompilerFinding, null>;
}
