import type { IAutoMovieTransform } from "../geometry/IAutoMovieTransform";
import type { IAutoMovieConstraintViolation } from "./IAutoMovieConstraintViolation";
import type { IAutoMoviePlacedContinuityMotionDelta } from "./IAutoMoviePlacedContinuityMotionDelta";

/**
 * Engine input and result for one declared placed transform, continuity edge or
 * custody requirement.
 */
export namespace IAutoMoviePlacedContinuity {
  /**
   * The producer's actual placed transform at one canonical presentation
   * instant.
   */
  export interface IEndpoint {
    /** Canonical film presentation seconds, finite and nonnegative. */
    readonly seconds: number;

    /**
     * Actual world TRS before any inspection sanitizes it. World translation is
     * in metres.
     */
    readonly transform: IAutoMovieTransform;
  }

  /** One declared observation or requirement at the caller's evidence path. */
  export type IProps = ITransformProps | IStepProps | ICustodyProps;

  /** The caller's evidence path, shared by every requirement kind. */
  export interface IPropsBase {
    /** The caller's evidence path. */
    readonly path: string;
  }

  /** A required placed transform. */
  export interface ITransformProps extends IPropsBase {
    /**
     * Admit the supplied raw canonical TRS or report an absent required
     * transform.
     */
    readonly kind: "transform";

    /**
     * Omission means the host cannot determine whether the required record
     * exists.
     */
    readonly observation?: ITransformObservation;
  }

  /** Whether the required transform record was found, selected by `kind`. */
  export type ITransformObservation =
    | ITransformObservationPresent
    | ITransformObservationMissing;

  /** The required transform record, as found. */
  export interface ITransformObservationPresent {
    /** The record exists. */
    readonly kind: "present";

    /** Its raw canonical TRS. */
    readonly transform: IAutoMovieTransform;
  }

  /** The required transform record is absent. */
  export interface ITransformObservationMissing {
    /** The record does not exist. */
    readonly kind: "missing";
  }

  /** A continuity relation between two canonical endpoints. */
  export interface IStepProps extends IPropsBase {
    /** Compare two owner-selected canonical endpoints. */
    readonly kind: "step";

    /**
     * A cut or declared discontinuity excludes the relation. Continuous may
     * include an explicitly required seam.
     */
    readonly boundary: "continuous" | "cut" | "discontinuity" | "unavailable";

    /** Outgoing endpoint. Omitted when this canonical endpoint was not observed. */
    readonly before?: IEndpoint;

    /**
     * Incoming endpoint. At a required seam it may have the same seconds as
     * before.
     */
    readonly after?: IEndpoint;

    /**
     * Maximum displacement in metres for this pair. Omission leaves the measure
     * unbounded.
     */
    readonly maxDistance?: number;

    /**
     * Maximum shortest angular separation in radians. Omission leaves the
     * measure unbounded.
     */
    readonly maxAngle?: number;
  }

  /** A custody requirement: who may hold the prop at this instant. */
  export interface ICustodyProps extends IPropsBase {
    /** Check the holder relation under the active authored custody requirement. */
    readonly kind: "custody";

    /**
     * The allowed holders at this exact instant. Null explicitly permits a free
     * prop.
     */
    readonly allowed: readonly (string | null)[];

    /**
     * Actual stable holder identity or null when known free. Omitted when the
     * owner could not be observed.
     */
    readonly holder?: string | null;
  }

  /**
   * Located failures and any measured continuous edge values, or explicit
   * coverage.
   */
  export type IResult = IResultChecked | IResultExcluded | IResultUnsupported;

  /** The success variant of `IResult`. */
  export interface IResultChecked {
    /** The pair was checked; `violations` holds any findings. */
    readonly success: true;

    /** Finds malformed required facts or a known expectation violation. */
    readonly violations: readonly IAutoMovieConstraintViolation[];

    /**
     * Available on valid continuous endpoint pairs, including those with no
     * supplied limits.
     */
    readonly motion?: IAutoMoviePlacedContinuityMotionDelta;
  }

  /** The `type: "excluded"` failure variant of `IResult`. */
  export interface IResultExcluded {
    /** The pair was not checked. */
    readonly success: false;

    /** Discriminant: the pair is intentionally excluded from the check. */
    readonly type: "excluded";
  }

  /** The `type: "unsupported"` failure variant of `IResult`. */
  export interface IResultUnsupported {
    /** The pair was not checked. */
    readonly success: false;

    /** Discriminant: the check does not cover this pair. */
    readonly type: "unsupported";
  }
}
