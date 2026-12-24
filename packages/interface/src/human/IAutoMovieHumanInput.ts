import type { IAutoMovieCompilerNode } from "../compiler";
import type { IAutoMovieVector3 } from "../geometry";
import type { AutoMovieHumanoidBone } from "../skeleton/AutoMovieHumanoidBone";
import type { AutoMovieHumanJointName } from "./construction/AutoMovieHumanJointName";
import type { IAutoMovieHumanHeadAnatomy } from "./head/IAutoMovieHumanHeadAnatomy";
import type { IAutoMovieHumanExtremityDimensions } from "./limb/IAutoMovieHumanExtremityDimensions";
import type { IAutoMovieHumanParameters } from "./parameters/IAutoMovieHumanParameters";
import type { IAutoMovieHumanSurveyPrior } from "./parameters/IAutoMovieHumanSurveyPrior";
import type { IAutoMovieHumanPose } from "./rig/IAutoMovieHumanPose";
import type { IAutoMovieHumanPreparedSkinJaw } from "./skin/IAutoMovieHumanPreparedSkinJaw";

/** Shared identity for the polygon figure, fitted garments and detailed skin. */
export type IAutoMovieHumanInput = IIdentity & (
  | { readonly parameters: IAutoMovieHumanInput.IParameters; readonly bones?: IAutoMovieHumanInput.IBones }
  | { readonly parameters?: never; readonly bones: IAutoMovieHumanInput.IBones }
);

interface IIdentity extends IAutoMovieCompilerNode {
  readonly type: "human";
  /**
   * Independently measured body mass in kilograms.
   *
   * This observation supplies no age or population estimate. It counts before
   * the mass of a prior, and a warning names a prior that differs. Without this
   * weight, a prior and a weighed part the person is drawn all the same: only
   * the masses are unknown, and the finding names the missing weight.
   *
   * @exclusiveMinimum 0
   */
  readonly massKg?: number;
  /**
   * Same-person observations for the humanSegments product, one for each
   * physical rig carrier, including the articulated digits. Exclude
   * descendants from parent masses. The observations are never rescaled. Parts
   * without one share what the weight of the person leaves by a prior. Where
   * the weight leaves nothing for them, or differs from the sum of all parts,
   * the weighed parts decide and a warning names the difference.
   *
   * @minItems 1
   */
  readonly segmentMasses?: readonly IAutoMovieHumanInput.ISegmentMass[];
  /** Omission requests observed measurements only. A finding names required data that is missing. */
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
  /**
   * Independent rest and native postures. Each supplied posture replaces the
   * absolute observations for that posture. Supply only one representation.
   * Skeleton and joint queries require no face, section or skin measurements.
   */
  export interface IBones {
    readonly T: readonly IAutoMovieHumanInput.IBone[];
    readonly bind?: readonly IAutoMovieHumanInput.IBone[];
    /**
     * T-posture calipers in metres. Foot points are offsets from the Foot
     * pivot in the same +X left, +Y up, +Z forward axes. The landmarks
     * move with the ankle when an ancestor changes length or direction.
     * Absolute observations retain their own frame and absolute points.
     */
    readonly sections?: Readonly<Partial<Record<AutoMovieHumanJointName, ICalipers>>>;
  }

  export type ICalipers = Pick<IObservation, "radius" | "section" | "wristRadius" | "foot">;

  /**
   * One directed anatomical station in metres, +X left, +Y up, +Z forward.
   * Parent rest axes are parallel to the figure axes. The upper arm shares
   * the scapula pivot and the subtalar joint shares the foot pivot. Author
   * those stations once as upper arm and foot respectively.
   */
  export interface IBone extends Pick<IObservation, "joint" | "source"> {
    /**
     * Root position or branch origin relative to its parent's joint.
     * Supply for hips, jaw, eyes, shoulders, upper legs, toes and the
     * thumb, index, ring and little finger roots. Continuations start
     * at the preceding endpoint, including neck, head, foot and middle finger.
     */
    readonly offset?: IAutoMovieVector3;
    /** Nonzero direction to the next station or terminal tip. */
    readonly direction: IAutoMovieVector3;
    /**
     * Distance to that station or tip in metres.
     * @exclusiveMinimum 0
     */
    readonly length: number;
    /** Transverse anatomical datum at the start of each path, transported along it. */
    readonly transverse?: IAutoMovieVector3;
  }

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

  /**
   * Measures of the person. State those that were taken and leave out the rest,
   * at any depth. The body is drawn with the likeliest value of every absent
   * measure, given all the stated ones.
   */
  export interface IParameters extends Omit<IAutoMovieHumanParameters, "pose" | "head" | "extremities"> {
    /** Cranial and facial dimensions. An absent size of the skull is estimated from all stated measures, an absent feature of the face from the sex. */
    readonly head?: IAutoMovieHumanHeadAnatomy.IInput;
    /** Dimensions of each hand and foot. An absent one is estimated from all stated measures, an absent thumb from the length of its hand. */
    readonly extremities?: IAutoMovieHumanHeadAnatomy.Partially<IAutoMovieHumanExtremityDimensions>;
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
