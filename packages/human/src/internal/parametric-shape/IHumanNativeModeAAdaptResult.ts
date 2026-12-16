import type {
  IAutoMovieHumanSegmentFrame,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";

import type { IHumanModeAUpdate } from "./IHumanModeAUpdate";
import type { IHumanNativeEditCoverage } from "./IHumanNativeEditCoverage";

/**
 * Result of adapting one set of `IAutoMovieHumanF1NativeLaw.IFields` into
 * closed-form Mode-A wall updates and eye-chamber-synchronized skeleton rest
 * frames (#5154).
 */
export interface IHumanNativeModeAAdaptResult {
  /** Coverage of controls changed from the neutral bind. */
  readonly edits: ReadonlyMap<string, IHumanNativeEditCoverage>;

  /** Per-owner Mode-A axes and directional tissue scale profiles. */
  readonly modeA: IHumanModeAUpdate;

  /**
   * Admitted scaled joint chain for the adapted fields (reusing the neutral
   * chain when skeletal lengths and hip support are unchanged).
   */
  readonly chain: readonly IAutoMovieHumanSegmentJoint[];

  /**
   * Complete anatomical segment rest frames in millimetres, including the
   * wall-coupled `eye` chamber transport (`computeHumanEyeChamberShift`) when
   * cranial wall calipers change.
   */
  readonly frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>;

  /**
   * True when every adapted Mode-A owner and every skeleton frame match the
   * neutral reference identically.
   */
  readonly identity: boolean;

  /**
   * True when every segment frame (including `eye`) matches the neutral
   * reference identically.
   */
  readonly skeletonIdentity: boolean;
}
