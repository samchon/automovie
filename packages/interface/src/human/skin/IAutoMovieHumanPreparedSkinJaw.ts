import type { AutoMovieQuaternionTuple } from "../../geometry/primitive/AutoMovieQuaternionTuple";
import type { AutoMovieVector3Tuple } from "../../geometry/primitive/AutoMovieVector3Tuple";
import type { IAutoMovieHumanHeadIdentity } from "../head/IAutoMovieHumanHeadIdentity";

/** The prepared jaw declares how it converts an incisor measurement to flexion. */
export type IAutoMovieHumanPreparedSkinJaw =
  | IAutoMovieHumanPreparedSkinJaw.IChord
  | IAutoMovieHumanPreparedSkinJaw.IInterincisal;

export namespace IAutoMovieHumanPreparedSkinJaw {
  /** Distances in millimetres. Zero channel travel means no calibrated motion. */
  export interface ITravel {
    /**
     * Perpendicular distance from the lower central edge midpoint to the rotation axis.
     * @exclusiveMinimum 0
     */
    reach: number;

    /**
     * Forward displacement of the lower incisors at full protrusion.
     * @minimum 0
     */
    protrusion: number;

    /**
     * Largest supported lateral excursion from the neutral midline.
     * The chord calibration uses a symmetric estimate.
     * @minimum 0
     */
    lateral: number;
  }

  /** Unregistered calibration. Its lower-edge chord is only a proxy for opening. */
  export interface IChord extends ITravel {
    type: "chord";
  }

  /** Straight-line distance between the upper and lower central edge midpoints. */
  export interface IInterincisal extends ITravel {
    type: "central-edge-ruler-v2";

    /**
     * Opaque local revision of the paired endpoint and neutral registration.
     * @minLength 1
     */
    observation: string;

    /** Origin of the endpoint slide paired with the opening observation. */
    source: "measured" | "estimated";

    /**
     * Maximum active separation, millimetres.
     * @minimum 5
     * @maximum 90
     */
    maximum: number;

    /**
     * Absolute separation of the two incisal midpoints at rest, millimetres.
     * @minimum 0
     * @exclusiveMaximum 90
     */
    neutral: number;

    /**
     * Lower edge midpoint travel from rest at maximum opening, millimetres.
     * @exclusiveMinimum 0
     */
    travel: number;

    /**
     * Observed excursion toward the person's left, millimetres.
     * @minimum 0
     * @maximum 25
     */
    left: number;

    /**
     * Observed excursion toward the person's right, millimetres.
     * @minimum 0
     * @maximum 25
     */
    right: number;

    /**
     * Rotation at maximum separation, degrees about the negative right axis.
     * @exclusiveMinimum 0
     * @exclusiveMaximum 180
     */
    flexionLimit: number;

    /** Angle from the upper to lower radial vector about anatomical right, radians. */
    phase: number;

    /**
     * Closest distance on the complete lower incisor circle, millimetres.
     * @minimum 0
     */
    minimumDistance: number;

    /**
     * Twice the geometric mean of the upper and lower radii, millimetres.
     * @exclusiveMinimum 0
     */
    diameter: number;
  }

  /** Registered neutral and active observations in the oral figure frame, millimetres. */
  export interface IRegistration {
    type: "central-edge-ruler-v2";

    /** Limits from the same person's head identity. */
    head: Pick<IAutoMovieHumanHeadIdentity, "mouthOpening" | "mandibularLaterotrusion">;

    /** Left condyle centre at rest. */
    leftCondyle: AutoMovieVector3Tuple;

    /** Right condyle centre at rest. */
    rightCondyle: AutoMovieVector3Tuple;

    /** Independent posterior-to-anterior direction of the registered occlusal plane. */
    occlusalForward: AutoMovieVector3Tuple;

    /** Pair the common condyle slide and the incisal separation in a single observation. */
    opening: {
      /**
       * Opaque local revision without identifying information.
       * @minLength 1
       */
      observation: string;
      source: "measured" | "estimated";
      /**
       * Separation at this endpoint. A changed head limit requires a new endpoint.
       * @minimum 5
       * @maximum 90
       */
      separation: number;
      /** Common displacement of both condyles in occlusal forward and up coordinates. */
      slide: [number, number];
    };

    /**
     * Independently registered side motions. Their larger incisal excursion
     * must match the head limit. Omit both when guidance is unknown.
     */
    lateral?: { left: IExcursion; right: IExcursion };

    /** Registered guided protrusion. Omit when no endpoint is available. */
    protrusion?: IExcursion;
  }

  /** An observed rigid endpoint. Intermediate expression blends remain estimates. */
  export interface IExcursion {
    /** Unit quaternion of the observed turn in the figure frame. */
    rotation: AutoMovieQuaternionTuple;

    /** Observed translation of the condyle midpoint in the figure frame, millimetres. */
    slide: AutoMovieVector3Tuple;
  }
}
