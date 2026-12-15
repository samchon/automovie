import type { IAutoMovieExternalMotionAdoptionReceipt } from "./IAutoMovieExternalMotionAdoptionReceipt";
import type { IAutoMovieExternalMotionRetargetHandoff } from "./IAutoMovieExternalMotionRetargetHandoff";

/** The selected take requires an explicit later transfer to a target rig. */
export interface IAutoMovieExternalMotionAdoptionReceiptRetarget
  extends IAutoMovieExternalMotionAdoptionReceipt.ISelection {
  /** Retarget mode discriminator. */
  mode: "retarget";

  /** Copied source binding, validated scale and unresolved target identity. */
  handoff: IAutoMovieExternalMotionRetargetHandoff;
}
