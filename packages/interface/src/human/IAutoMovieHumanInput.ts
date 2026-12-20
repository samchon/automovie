import type { IAutoMovieCompilerNode } from "../compiler";
import type { IAutoMovieVector3 } from "../geometry";
import type { AutoMovieHumanJointName } from "./construction/AutoMovieHumanJointName";
import type { IAutoMovieHumanParameters } from "./parameters/IAutoMovieHumanParameters";
import type { IAutoMovieHumanSurveyPrior } from "./parameters/IAutoMovieHumanSurveyPrior";
import type { IAutoMovieHumanPose } from "./rig/IAutoMovieHumanPose";
import type { IAutoMovieHumanPreparedSkinJaw } from "./skin/IAutoMovieHumanPreparedSkinJaw";

/** Shared identity for the polygon figure, fitted garments and detailed skin. */
export interface IAutoMovieHumanInput extends IAutoMovieCompilerNode {
  readonly type: "human";
  readonly parameters: IAutoMovieHumanInput.IParameters;
  /** Omission requests observed measurements only. Refuse missing required data. */
  readonly prior?: IAutoMovieHumanSurveyPrior;
  /** Independent landmarks before drawing or fitting a surface. */
  readonly observations?: readonly IAutoMovieHumanInput.IObservation[];
  /** Registered condyles and incisor observations belong to the neutral subject. */
  readonly jaw?: IAutoMovieHumanPreparedSkinJaw.IRegistration;
}

export namespace IAutoMovieHumanInput {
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
  }
}
