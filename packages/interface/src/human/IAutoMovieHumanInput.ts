import type { IAutoMovieCompilerNode } from "../compiler";
import type { IAutoMovieVector3 } from "../geometry";
import type { AutoMovieHumanoidBone } from "../skeleton/AutoMovieHumanoidBone";
import type { AutoMovieHumanJointName } from "./construction/AutoMovieHumanJointName";
import type { IAutoMovieHumanParameters } from "./parameters/IAutoMovieHumanParameters";
import type { IAutoMovieHumanSurveyPrior } from "./parameters/IAutoMovieHumanSurveyPrior";
import type { IAutoMovieHumanPose } from "./rig/IAutoMovieHumanPose";
import type { IAutoMovieHumanPreparedSkinJaw } from "./skin/IAutoMovieHumanPreparedSkinJaw";

/** Shared identity for the polygon figure, fitted garments and detailed skin. */
export interface IAutoMovieHumanInput extends IAutoMovieCompilerNode {
  readonly type: "human";
  readonly parameters: IAutoMovieHumanInput.IParameters;
  /**
   * Independently measured body mass in kilograms.
   *
   * This observation supplies no age or population estimate. A mass prior
   * must agree with it. Refuse a concurrent BMI prior.
   *
   * @exclusiveMinimum 0
   */
  readonly massKg?: number;
  /**
   * Same-person observations for the humanSegments product. Cover each
   * physical rig carrier exactly once, including the articulated digits.
   * Exclude descendants from parent masses. The sum must agree with the
   * independently measured massKg or mass prior for this subject. A BMI
   * estimate cannot establish this total. Never rescale the observations.
   *
   * @minItems 1
   */
  readonly segmentMasses?: readonly IAutoMovieHumanInput.ISegmentMass[];
  /** Omission requests observed measurements only. Refuse missing required data. */
  readonly prior?: IAutoMovieHumanSurveyPrior;
  /**
   * Independent landmarks before drawing or fitting a surface.
   *
   * Each joint and posture pair occurs at most once. Bind and T observations
   * of the same joint record independent stations for registration.
   */
  readonly observations?: readonly IAutoMovieHumanInput.IObservation[];
  /** Registered condyles and incisor observations belong to the neutral subject. */
  readonly jaw?: IAutoMovieHumanPreparedSkinJaw.IRegistration;
}

export namespace IAutoMovieHumanInput {
  /** Mass of one carrier, with uniform density within its registered solids. */
  export interface ISegmentMass {
    readonly bone: AutoMovieHumanoidBone;
    /**
     * Finite measured kilograms belonging to this carrier alone.
     *
     * @exclusiveMinimum 0
     */
    readonly massKg: number;
    /** Nonblank reference identifying the subject and the measurement. */
    readonly source: string;
  }

  export interface IParameters extends Omit<IAutoMovieHumanParameters, "pose"> {
    readonly pose?: IAutoMovieHumanInput.IPose;
  }

  /**
   * Sparse clinical pose.
   *
   * An omitted side selects clinical zero, exactly as
   * an empty side does. A rig coordinate left at bind rest is a separate
   * request expressed by a null axis of a joint pose.
   */
  export interface IPose extends Omit<IAutoMovieHumanPose, "arms" | "legs"> {
    readonly arms?: Partial<NonNullable<IAutoMovieHumanPose["arms"]>>;
    readonly legs?: Partial<NonNullable<IAutoMovieHumanPose["legs"]>>;
  }

  /** One measured datum. Do not mirror the other side or derive pivots from skin. */
  export interface IObservation {
    readonly joint: AutoMovieHumanJointName;
    readonly source: string;
    readonly posture: "anatomical" | "bind" | "T";
    /** Coordinate order and unit of the observation, before compiler conversion. */
    readonly frame: "forward-up-left-mm" | "left-up-forward-m";
    readonly center: IAutoMovieVector3;
    /** Observed unit transverse direction, absent when unmeasured. */
    readonly transverse?: IAutoMovieVector3;
    /** Second observed point along the bone, in the same frame and units as center. */
    readonly toward?: IAutoMovieVector3;
    /**
     * Observed segment radius in the frame's length unit.
     *
     * @exclusiveMinimum 0
     */
    readonly radius?: number;
    /** Trunk calipers in this posture and the frame's length unit. */
    readonly section?: IAutoMovieHumanInput.ISection;
    /**
     * Observed wrist ring radius in the frame's length unit.
     *
     * @exclusiveMinimum 0
     */
    readonly wristRadius?: number;
    /** Foot stations and calipers in this posture and coordinate frame. */
    readonly foot?: IAutoMovieHumanInput.IFoot;
  }

  /** Horizontal section measured independently of the joint pivot. */
  export interface ISection {
    /**
     * Full transverse breadth.
     *
     * @exclusiveMinimum 0
     */
    readonly breadth: number;
    /**
     * Full sagittal depth.
     *
     * @exclusiveMinimum 0
     */
    readonly depth: number;
    /** Height above the observed floor when distinct from the pivot height. */
    readonly height?: number;
  }

  /** Foot survey at the heel plane and metatarsal heads. */
  export interface IFoot {
    /** Point on the heel plane at the transverse station of the hallux tip. */
    readonly heel: IAutoMovieVector3;
    /** Midpoint of the measured heel breadth on the rear plane. */
    readonly heelMiddle: IAutoMovieVector3;
    /**
     * Full heel breadth.
     *
     * @exclusiveMinimum 0
     */
    readonly heelBreadth: number;
    /** Midpoint of the measured breadth across the metatarsal heads. */
    readonly ballMiddle: IAutoMovieVector3;
    /**
     * Full breadth across the metatarsal heads.
     *
     * @exclusiveMinimum 0
     */
    readonly ballBreadth: number;
  }
}
