import type { IAutoMovieClip } from "../../core/IAutoMovieClip";
import type { IAutoMovieExternalModelInspection } from "../../model/IAutoMovieExternalModelInspection";
import type { IAutoMovieMotionImport } from "../import/IAutoMovieMotionImport";
import type { IAutoMovieExternalMotionAdoptionDecision } from "./IAutoMovieExternalMotionAdoptionDecision";
import type { IAutoMovieExternalMotionAdoptionReceiptNative } from "./IAutoMovieExternalMotionAdoptionReceiptNative";
import type { IAutoMovieExternalMotionAdoptionReceiptRetarget } from "./IAutoMovieExternalMotionAdoptionReceiptRetarget";
import type { IAutoMovieExternalMotionSource } from "./IAutoMovieExternalMotionSource";

/**
 * Receipt that connects one take of an identified file to the rig that shall move so. It
 * copies everything it holds, so mutating it never changes the inspection or the
 * decision it came from.
 */
export type IAutoMovieExternalMotionAdoptionReceipt =
  | IAutoMovieExternalMotionAdoptionReceiptNative
  | IAutoMovieExternalMotionAdoptionReceiptRetarget;

/** Inputs from which a motion adoption receipt is made. */
export namespace IAutoMovieExternalMotionAdoptionReceipt {
  /** Copied source identity and selected take shared by both modes. */
  export interface ISelection {
    /** Copy of the source identity that was compared with the inspection. */
    source: IAutoMovieExternalMotionSource;

    /**
     * Deep copy of the selected take as the file states it. A take that the file does
     * not have moves nothing.
     */
    take: IAutoMovieClip;

    /** Every node of the file, in the form in which a fit reads it. */
    links: readonly IAutoMovieMotionImport.ILink[];

    /** What does not agree, and what was taken instead. Empty for none. */
    findings: IAutoMovieMotionImport.IFinding[];
  }
  /**
   * One explicit decision about an inspected source.
   *
   * Whatever does not agree is told in the findings of the receipt. Adoption verifies the
   * spelling of the digest and does not hash the bytes. It neither moves a body nor
   * resolves the target.
   */
  export interface IProps {
    /**
     * Result of the profile `gltf-motion-v1` for the source bytes, borrowed for this
     * synchronous call.
     */
    inspection: IAutoMovieExternalModelInspection;

    /**
     * Manifest identity. The caller binds the digest to the bytes before inspection.
     */
    source: IAutoMovieExternalMotionSource;

    /**
     * The take and its use, borrowed unchanged until adoption completes.
     */
    decision: IAutoMovieExternalMotionAdoptionDecision;
  }
}
