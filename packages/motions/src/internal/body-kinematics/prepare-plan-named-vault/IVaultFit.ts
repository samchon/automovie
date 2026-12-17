import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISupportStationClearance } from "../../stationing/ISupportStationClearance";
import type { IVaultSolution } from "./IVaultSolution";
import type { VaultPhase } from "./VaultPhase";

/** Contact geometry and whole-body fit bound to a single crossing. */
export interface IVaultFit {
  /** World position of the palm socket with the hand surface on the top. */
  station: IAutoMovieVector3;
  /** Toe height above the entry floor during swing, in metres. */
  lift: number;
  /** What the body keeps clear between the keys, as the keys are fitted. */
  clearance: ISupportStationClearance;
  /** Freeze the displayed joint configuration for a support key. */
  articulate(
    posture: IAutoMovieMotionHumanPosture,
    pose?: IAutoMoviePose,
  ): IAutoMovieMotionHumanPosture;
  /**
   * Fit both feet and the bearing palm together.
   *
   * `prior` is the key before this one, which the fit continues from when the
   * canonical start misses a goal.
   */
  solve(
    feet: Record<AutoMovieHumanSide, IAutoMovieVector3>,
    phase: VaultPhase,
    moving: AutoMovieHumanSide,
    prior: IAutoMovieMotionHumanPosture,
    transferFrom?: IAutoMovieMotionHumanPosture,
  ): IVaultSolution;
}
