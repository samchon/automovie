import type { IAutoMovieExternalMotionAdoptionReceipt } from "./IAutoMovieExternalMotionAdoptionReceipt";
import type { IAutoMovieExternalMotionNativeHandoff } from "./IAutoMovieExternalMotionNativeHandoff";

/** The selected take remains on the declared source rig. */
export interface IAutoMovieExternalMotionAdoptionReceiptNative
  extends IAutoMovieExternalMotionAdoptionReceipt.ISelection {
  /** Native mode discriminator. */
  mode: "native";

  /**
   * Copied native binding; conversion to executable motion remains a later
   * operation.
   */
  handoff: IAutoMovieExternalMotionNativeHandoff;
}
