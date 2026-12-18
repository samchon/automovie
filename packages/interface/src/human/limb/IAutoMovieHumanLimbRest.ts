import type { IAutoMovieLoftContract } from "../../construction/assembly/IAutoMovieLoftContract";
import type { IAutoMovieGeometryError } from "../../errors/IAutoMovieGeometryError";
import type { IAutoMovieResult } from "../../errors/IAutoMovieResult";
import type { AutoMovieVector3Tuple } from "../../geometry/primitive/AutoMovieVector3Tuple";
import type { AutoMovieHumanSide } from "../anatomy/AutoMovieHumanSide";
import type { IAutoMovieHumanArmConstruction } from "../construction/IAutoMovieHumanArmConstruction";
import type { IAutoMovieHumanFootConstruction } from "../construction/IAutoMovieHumanFootConstruction";
import type { IAutoMovieHumanLegConstruction } from "../construction/IAutoMovieHumanLegConstruction";
import type { AutoMovieHumanSex } from "../parameters/AutoMovieHumanSex";
import type { IAutoMovieHumanArmBones } from "../skeleton/IAutoMovieHumanArmBones";
import type { IAutoMovieHumanFootBones } from "../skeleton/IAutoMovieHumanFootBones";
import type { IAutoMovieHumanHandBones } from "../skeleton/IAutoMovieHumanHandBones";
import type { IAutoMovieHumanLegBones } from "../skeleton/IAutoMovieHumanLegBones";

/**
 * Sided limb-rest requests and the shoulder and lower-body attachment inputs,
 * before skin.
 */
export namespace IAutoMovieHumanLimbRest {
  /** Leg rest and the foot's own local centres, before skin. */
  export interface ILeg extends ILegPlacement {
    /** Original foot centres before the same stance translation. */
    foot: IAutoMovieHumanFootBones.IBones;
  }

  /** Original leg placement and stance translation; no skin is read. */
  export interface ILegPlacement extends Pick<
    IAutoMovieHumanLegBones.IBones,
    "hip" | "knee" | "ankle"
  > {
    /** Translation of the foot's own XZ origin under the ankle. */
    shift: [number, number];
  }

  /**
   * Explicit independent requests; construction and metadata prepare no
   * sibling.
   */
  export interface IOutput {
    /** Resolve only this arm and hand from their direct attachment definition. */
    arm(
      side: AutoMovieHumanSide,
    ): IAutoMovieResult<IArm, IAutoMovieGeometryError, null>;

    /** Resolve only this leg and foot from the shared lower-body datum. */
    leg(side: AutoMovieHumanSide): ILeg;
  }

  /** Rest requests when the supplied shoulder is already admitted. */
  export interface IAdmittedOutput extends IOutput {
    /** Prepare the actual arm from its admitted attachment. */
    arm(
      side: AutoMovieHumanSide,
    ): IAutoMovieResult.ISuccess<IArm, IAutoMovieGeometryError>;
  }

  /** Actual side-qualified arm and hand, before any source curve. */
  export interface IArm {
    /** Rest joint centres, calibration mm. */
    bones: Pick<IAutoMovieHumanArmBones.IBones, "shoulder" | "elbow" | "wrist">;

    /** Identical hand record consumed by its source and bind bones. */
    hand: IAutoMovieHumanHandBones.IOutput;

    /** Acromion-to-GH vertical projection used by the public upper-arm law. */
    projection: number;
  }

  /** Only the attachment point/frame needed by the arm law; no parent part. */
  export interface IShoulder {
    /** Canonical-left glenohumeral centre in calibration mm. */
    glenohumeral: AutoMovieVector3Tuple;

    /** Canonical-left acromion point in the same frame and unit. */
    shoulder: AutoMovieVector3Tuple;
  }

  /** Required public inputs and explicit numerical attachment suppliers. */
  export interface IInput {
    /** Calibration stature, mm. */
    stature: number;

    /** Public arm/hand inputs in their original calibration units. */
    arms: IAutoMovieHumanArmConstruction.IInputs;

    /** Public sided foot inputs. */
    feet: IAutoMovieHumanFootConstruction.IInputs;

    /** Public leg inputs. */
    legs: IAutoMovieHumanLegConstruction.IInputs;

    /** Resolved anatomical sex for the original hand law. */
    sex: AutoMovieHumanSex;

    /** Same call-owned diagnostics sink used by hand placement. */
    diagnostics: IAutoMovieLoftContract.IDiagnostic[];

    /** Explicit common shoulder definition, requested only by an arm. */
    shoulder(): IAutoMovieResult<IShoulder, IAutoMovieGeometryError, null>;

    /**
     * Observed hip centre forward of the ankles' midpoint, calibration mm,
     * for both legs. Absent, the legs' measured default places it.
     */
    hipForward?: number;
  }

  /** Inputs with an already admitted, fully usable shoulder supplier. */
  export interface IAdmittedInput extends IInput {
    /** Return the admitted shoulder on demand. */
    shoulder(): IAutoMovieResult.ISuccess<IShoulder, IAutoMovieGeometryError>;
  }
}
