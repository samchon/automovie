import type { IAutoMovieConstraintError } from "../../errors/IAutoMovieConstraintError";
import type { IAutoMovieResult } from "../../errors/IAutoMovieResult";
import type { IAutoMovieMotion } from "../schedule/IAutoMovieMotion";
import type { IAutoMovieHumanoidRetargetCharacterization } from "./IAutoMovieHumanoidRetargetCharacterization";
import type { IAutoMovieRetargetSiteContact } from "./IAutoMovieRetargetSiteContact";

/**
 * Result of retargeting. The clip and its characterization are available
 * after structural, scale, and target-ROM admission. Contact residual warnings
 * retain the admitted clip. If pinning makes that clip invalid, its diagnostics
 * accompany the target-valid clip with the authored joint angles. The output
 * borrows unchanged pose and expression data from the source.
 *
 * @todo Waits for the engine to map one joint tree to another by data. Then any
 *   joint tree, and that mapping, replace this type.
 */
export type IAutoMovieHumanoidRetargetResult = IAutoMovieResult<
  IAutoMovieHumanoidRetargetResult.IValue,
  IAutoMovieConstraintError,
  IAutoMovieHumanoidRetargetResult.IValue | null
>;

export namespace IAutoMovieHumanoidRetargetResult {
  /** An admitted clip and the binding needed to play it. */
  export interface IValue {
    /** Retargeted clip. */
    motion: IAutoMovieMotion;

    /** The rig characterization required to play the clip on the target. */
    characterization: IAutoMovieHumanoidRetargetCharacterization;

    /**
     * How each of `contacts.sites` came out, in their order. Empty when none
     * was given or the clip kept its authored joint angles.
     */
    contacts: IAutoMovieRetargetSiteContact.IReport[];
  }
}
