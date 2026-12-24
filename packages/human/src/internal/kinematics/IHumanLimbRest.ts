import type {
  AutoMovieBodySide,
  AutoMovieHumanSex,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import type { IHumanArmBones } from "../arm/IHumanArmBones";
import type { IHumanPosture } from "../body-anatomy/posture/IHumanPosture";
import type { IHumanFootBones } from "../foot/IHumanFootBones";
import type { IHumanHandBones } from "../hand/IHumanHandBones";
import type { IHumanLegBones } from "../leg/IHumanLegBones";
import type { IHumanLegHeights } from "../leg/IHumanLegHeights";
import type { IHumanArmConstruction } from "./IHumanArmConstruction";
import type { IHumanFootConstruction } from "./IHumanFootConstruction";

/**
 * Sided limb-rest requests and the shoulder and lower-body attachment inputs,
 * before skin.
 */
export namespace IHumanLimbRest {
  /** Leg rest and the foot's own local centres, before skin. */
  export interface ILeg extends ILegPlacement {
    /** Original foot centres before the same stance translation. */
    foot: IHumanFootBones.IBones;
  }

  /** Original leg placement and stance translation; no skin is read. */
  export interface ILegPlacement extends Pick<
    IHumanLegBones.IBones,
    "hip" | "knee" | "ankle"
  > {
    /** Way of the foot's own origin on the floor to its place under the ankle. */
    shift: AutoMovieVector3Tuple;
  }

  /**
   * Explicit independent requests; construction and metadata prepare no
   * sibling.
   */
  export interface IOutput {
    /** Resolve only this arm and hand from their direct attachment definition. */
    arm(side: AutoMovieBodySide): IArm;

    /** Resolve only this leg and foot from the shared lower-body datum. */
    leg(side: AutoMovieBodySide): ILeg;
  }

  /** Actual side-qualified arm and hand, before any source curve. */
  export interface IArm {
    /** Rest joint centres, calibration mm. */
    bones: Pick<IHumanArmBones.IBones, "shoulder" | "elbow" | "wrist">;

    /** Identical hand record consumed by its source and bind bones. */
    hand: IHumanHandBones.IOutput;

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

  /** Required public inputs and the common shoulder. */
  export interface IInput {
    /** Public arm/hand inputs in their original calibration units. */
    arms: IHumanArmConstruction.IInputs;

    /** Public sided foot inputs. */
    feet: IHumanFootConstruction.IInputs;

    /** Heights of the hips and the knees, one for both legs. */
    legs: IHumanLegHeights.IOutput;

    /** Resolved anatomical sex for the original hand law. */
    sex: AutoMovieHumanSex;

    /** The common shoulder from which both arms hang. */
    shoulder: IShoulder;

    /** The hips' centre forward of the ankles' midpoint, calibration mm, for both legs. */
    hipForward: number;

    /** The posture in which the limbs are drawn. */
    posture: IHumanPosture;
  }
}
