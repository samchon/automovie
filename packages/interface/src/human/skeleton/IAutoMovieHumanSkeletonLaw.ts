import type { IAutoMovieLoftContract } from "../../construction/assembly/IAutoMovieLoftContract";
import type { AutoMovieVector3Tuple } from "../../geometry/primitive/AutoMovieVector3Tuple";
import type { IAutoMovieHumanCalibrationBone } from "../anthropometry/IAutoMovieHumanCalibrationBone";
import type { IAutoMovieHumanTrunkLandmarks } from "../anthropometry/IAutoMovieHumanTrunkLandmarks";
import type { IAutoMovieHumanArmConstruction } from "../construction/IAutoMovieHumanArmConstruction";
import type { IAutoMovieHumanFootConstruction } from "../construction/IAutoMovieHumanFootConstruction";
import type { IAutoMovieHumanLegConstruction } from "../construction/IAutoMovieHumanLegConstruction";
import type { IAutoMovieHumanHeadLane } from "../head/IAutoMovieHumanHeadLane";
import type { IAutoMovieHumanLimbRest } from "../limb/IAutoMovieHumanLimbRest";
import type { AutoMovieHumanSex } from "../parameters/AutoMovieHumanSex";
import type { IAutoMovieHumanHandBones } from "./IAutoMovieHumanHandBones";

/**
 * Parent-before-child bind bone records and the shared anatomical inputs used
 * to place them.
 */
export namespace IAutoMovieHumanSkeletonLaw {
  /** The person whose bones are placed. */
  export interface IRoot {
    /** Stature in calibration mm. */
    stature: number;

    /** Receives the findings that placing the hands reports. */
    diagnostics?: IAutoMovieLoftContract.IDiagnostic[];
  }

  /** Body inputs whose attached arm requests have an admitted shoulder. */
  export interface IAdmittedBodyInputs extends IBodyInputs {
    /** Already admitted arm rest supplier. */
    limbs?: IAutoMovieHumanLimbRest.IAdmittedOutput;
  }
  /**
   * Bind bones and the identical pure hand records from which their joints were
   * placed.
   */
  export interface IOutput {
    /** Parent-before-child bone records. */
    bones: IAutoMovieHumanCalibrationBone[];

    /** Actual sided joint/material-frame definitions, before any digit skin. */
    hands: Record<"left" | "right", IAutoMovieHumanHandBones.IOutput>;
  }

  /** What the skeleton reads besides the root. */
  export interface IInputs {
    /** The arms' lengths, tapes and hands. */
    arms: IAutoMovieHumanArmConstruction.IInputs;

    /** The feet's dimensions. */
    feet: IAutoMovieHumanFootConstruction.IInputs;

    /** The legs' tapes and controls. */
    legs: IAutoMovieHumanLegConstruction.IInputs;

    /**
     * The trunk's defining landmarks the skeleton reads, canonical left side:
     * the column's axis, the crotch height and the shoulder's two points.
     */
    trunk: Pick<
      IAutoMovieHumanTrunkLandmarks,
      "axis" | "crotch" | "shoulder" | "glenohumeral"
    >;

    /** The head's joint and eye references. */
    head: IAutoMovieHumanHeadLane.IOutput;

    /** The resolved anatomical sex used by digit dimensions. */
    sex: AutoMovieHumanSex;
  }

  /**
   * Body-owned joints and their true neck attachment datum; no head mass or eye
   * placement is needed.
   */
  export interface IBodyInputs extends Omit<IInputs, "head"> {
    /** Shared world neck-base position in calibration mm. */
    neckBase: AutoMovieVector3Tuple;

    /** Shared normal-neck lateral scale in calibration mm. */
    neckRadius: number;

    /** This invocation's limb rest; omitted, a new one is built from inputs. */
    limbs?: IAutoMovieHumanLimbRest.IOutput;
  }
}
