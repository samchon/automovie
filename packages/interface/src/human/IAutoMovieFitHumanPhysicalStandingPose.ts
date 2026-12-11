import type { IAutoMovieResult } from "../core/IAutoMovieResult";
import type { IAutoMovieRigidTransform } from "../geometry/IAutoMovieRigidTransform";
import type { IAutoMoviePhysicalProfile } from "../physics/IAutoMoviePhysicalProfile";
import type { IAutoMovieGeometryError } from "../validation/IAutoMovieGeometryError";

/** Transfer a supported authored Human pose to native motor coordinates. */
export namespace IAutoMovieFitHumanPhysicalStandingPose {
  /**
   * One articulated standing pose whose soles bear on a horizontal ground plane
   * as the motion foot model reads them; the transfer plants the collider soles
   * on it and opens an arm resting on the body clear of the rigid colliders.
   */
  export interface IInput {
    /** Canonical Human profile supplying the actual foot and toe colliders. */
    profile: IAutoMoviePhysicalProfile;

    /** Complete authored rigid segment transforms in world metres. */
    targets: Readonly<Record<string, IAutoMovieRigidTransform>>;

    /** Source ground elevation in world metres. */
    floor: number;

    /** Positive metre bound for the fit residual and standing contact. */
    tolerance: number;

    /** Positive articulation budget, at most 64 updates. */
    iterations: number;
  }

  /** Fitted motor targets, or errors and the measured residual when available. */
  export type IResult =
    | IAutoMovieResult.ISuccess<IFitted, IError>
    | IAutoMovieResult.IFailure<IUnresolved, IError>;

  /** Owned native motor goals and their geometric fit residual. */
  export interface IFitted {
    /** Every segment's accepted rigid transform, in world metres. */
    targets: Record<string, IAutoMovieRigidTransform>;
    /** Measured fit residual in metres. */
    residual: number;
  }

  /** The geometric reading retained when a standing fit is refused. */
  export interface IUnresolved {
    /** Residual in metres when fitting already started. */
    residual?: number;
  }

  /** The condition that refused the transfer. */
  export type Refusal =
    | "input"
    | "support-geometry"
    | "support-plane"
    | "anchor"
    | "fit"
    | "joint-limit"
    | "balance";

  /** Failed standing condition and the input that led to it. */
  export interface IError extends IAutoMovieGeometryError {
    readonly reason: Refusal;
  }
}
