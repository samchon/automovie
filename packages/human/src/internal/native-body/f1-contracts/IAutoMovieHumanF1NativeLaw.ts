import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanNativeFields,
  IAutoMovieHumanNativeProjectionPath,
} from "@automovie/interface";

import type { HumanArmSketch } from "../../arm/f1-arm/HumanArmSketch";
import type { HumanLegSketch } from "../../leg/f1-leg/HumanLegSketch";
import type { HumanHandSketch } from "../../limbs/distal-wall/HumanHandSketch";
import type { HumanToeSketch } from "../../limbs/distal-wall/HumanToeSketch";
import type { HumanTrunkSketch } from "../trunk-sketch/HumanTrunkSketch";
import type { IAutoMovieHumanF1 } from "./IAutoMovieHumanF1";

/** Native F1 material inputs and reusable original-source preparation. */
export namespace IAutoMovieHumanF1NativeLaw {
  /** Compatibility names for the shared native measurement contracts. */
  export type ISize = IAutoMovieHumanNativeFields.ISize;
  export interface IFields extends IAutoMovieHumanNativeFields {
    /** Replacement profiles in the provider's bind frames, before caliper edits. */
    trunkSections?: readonly HumanTrunkSketch[];
    /** Signed contacts and arc controls at the arm's original joint offsets. */
    armSketches?: readonly HumanArmSketch[];
    /** Signed contacts and arc controls at the leg's original joint offsets. */
    legSketches?: readonly HumanLegSketch[];
    /** Palm and finger contours by joint and signed offset in millimetres. */
    handSketches?: Readonly<Record<string, readonly HumanHandSketch[]>>;
    /** Exposed toe pad sections by ray name and signed hinge offset. */
    toeSketches?: Readonly<Record<string, readonly HumanToeSketch[]>>;
  }
  export type ITapeFields = IAutoMovieHumanNativeFields.ITapeFields;

  /**
   * One immutable-original invocation shared by complete and tape-only
   * construction.
   */
  export interface IPrepared {
    /** Borrowed calibration P; callers build changed fields without mutating it. */
    readonly fields: IFields;

    /**
     * Actual original caliper and projection reads, with their shared
     * preparation time.
     */
    readonly calibration: IPreparedCalibration;

    /** Complete changed figure through the same native generating owner. */
    apply: (
      fields: IFields,
      bone: IAutoMovieHumanF1.IAssembly,
    ) => IAutoMovieHumanF1.IAssembly;

    /** Only the source definitions used by candidate tape inversion. */
    tapeFamilies: (fields: ITapeFields) => ITapeFamilies;
  }

  /** The source families a tape is measured on. */
  export interface ITapeFamilies {
    /** The trunk's conic family. */
    trunk: IAutoMovieHumanConicLoft.IFamily;

    /** The breast's conic family. */
    breast: IAutoMovieHumanConicLoft.IFamily;
  }

  /** The calibration object of {@link IPrepared}. */
  export interface IPreparedCalibration {
    /** Complete-source caliper read attempts during this preparation. */
    nativeSourceReadAttempts: number;

    /**
     * Endpoint Point0 and station2 attempts for the one original projection
     * datum, separate from calipers.
     */
    originalProjection: IAutoMovieHumanNativeProjectionPath.IProjectionOwner["calibration"];

    /** Elapsed preparation interval measured by the existing caller, ms. */
    milliseconds: number;
  }
}
