import type { IAutoMovieClip } from "../../core/IAutoMovieClip";
import type { IAutoMovieExternalModelInspection } from "../../model/IAutoMovieExternalModelInspection";
import type { IAutoMovieExternalMotionAdoptionDecision } from "./IAutoMovieExternalMotionAdoptionDecision";
import type { IAutoMovieExternalMotionAdoptionReceiptNative } from "./IAutoMovieExternalMotionAdoptionReceiptNative";
import type { IAutoMovieExternalMotionAdoptionReceiptRetarget } from "./IAutoMovieExternalMotionAdoptionReceiptRetarget";
import type { IAutoMovieExternalMotionSource } from "./IAutoMovieExternalMotionSource";

/**
 * Receipt connecting one byte-pinned take to native playback or a later engine
 * retarget pass. It copies everything it holds, so mutating it never changes
 * the inspection or the decision it came from.
 */
export type IAutoMovieExternalMotionAdoptionReceipt =
  | IAutoMovieExternalMotionAdoptionReceiptNative
  | IAutoMovieExternalMotionAdoptionReceiptRetarget;

/** Inputs whose validation produces a motion adoption receipt. */
export namespace IAutoMovieExternalMotionAdoptionReceipt {
  /** Copied source identity and selected take shared by both modes. */
  export interface ISelection {
    /** Copy of the source identity that was checked against the inspection. */
    source: IAutoMovieExternalMotionSource;

    /**
     * Deep copy of the selected take on the declared source rig, with its
     * tracks in source order.
     *
     * A rotation key is relative to its bone's parent bone. It includes any
     * static unmapped node between the two, as the rig's rest does.
     */
    take: IAutoMovieClip;
  }
  /**
   * One explicit decision against an unmodified resident-byte inspection.
   *
   * Adoption throws at the first failed source-identity, take, mapping, mapped
   * rest-basis or mode-field check. It verifies digest spelling, not byte
   * hashing, and it does not convert the clip or resolve a retarget
   * destination.
   */
  export interface IProps {
    /**
     * Unmodified gltf-motion-v1 result for the exact source bytes, borrowed for
     * this synchronous call.
     */
    inspection: IAutoMovieExternalModelInspection;

    /**
     * Manifest identity; the caller must establish the digest-to-byte binding
     * before inspection.
     */
    source: IAutoMovieExternalMotionSource;

    /**
     * Explicit take, source rig and mapping; no fields receive defaults.
     * Borrowed unchanged until adoption completes.
     */
    decision: IAutoMovieExternalMotionAdoptionDecision;
  }
}
