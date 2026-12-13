import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IVaultSolution } from "./IVaultSolution";
import type { VaultPhase } from "./VaultPhase";

/** Contact geometry and whole-body fit bound to a single crossing. */
export interface IVaultFit {
  /** World position of the palm socket with the hand surface on the top. */
  station: IAutoMovieVector3;
  /** Toe height above the entry floor during swing, in metres. */
  lift: number;
  /** Freeze the displayed joint configuration for a support key. */
  articulate(
    posture: IAutoMovieMotionHumanPosture,
    pose?: IAutoMoviePose,
  ): IAutoMovieMotionHumanPosture;
  /** Fit both feet and the bearing palm together. */
  solve(
    feet: Record<AutoMovieHumanSide, IAutoMovieVector3>,
    phase: VaultPhase,
    moving: AutoMovieHumanSide,
    transferFrom?: IAutoMovieMotionHumanPosture,
  ): IVaultSolution;
}
