import type { IAutoMovieResult } from "../core/IAutoMovieResult";
import type { IAutoMovieConstraintError } from "../validation/IAutoMovieConstraintError";
import type { IAutoMovieHumanoidRetargetCharacterization } from "./IAutoMovieHumanoidRetargetCharacterization";
import type { IAutoMovieMotion } from "./IAutoMovieMotion";

/**
 * Result of retargeting. The clip and its characterization are available
 * after structural, scale, and target-ROM admission. Contact residual warnings
 * retain the admitted clip. The output clip borrows unchanged pose and expression data
 * from the source, so consumers treat it as immutable.
 */
export type IAutoMovieHumanoidRetargetResult =
  | IAutoMovieResult.ISuccess<IAutoMovieHumanoidRetargetResult.IValue, IAutoMovieConstraintError>
  | IAutoMovieResult.IFailure<null, IAutoMovieConstraintError>;

export namespace IAutoMovieHumanoidRetargetResult {
  /** An admitted clip and the binding needed to play it. */
  export interface IValue {
    /** Retargeted clip. */
    motion: IAutoMovieMotion;

    /** The rig characterization required to play the clip on the target. */
    characterization: IAutoMovieHumanoidRetargetCharacterization;
  }
}
