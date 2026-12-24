import type { IAutoMovieExternalMotionAdoptionReceipt } from "./IAutoMovieExternalMotionAdoptionReceipt";
import type { IAutoMovieExternalMotionNativeHandoff } from "./IAutoMovieExternalMotionNativeHandoff";

/** The selected take plays on the model with which it came. */
export interface IAutoMovieExternalMotionAdoptionReceiptNative
  extends IAutoMovieExternalMotionAdoptionReceipt.ISelection {
  /** Native mode discriminator. */
  mode: "native";

  /**
   * The map for the rig of that model. The fit makes the motion.
   */
  handoff: IAutoMovieExternalMotionNativeHandoff;
}
