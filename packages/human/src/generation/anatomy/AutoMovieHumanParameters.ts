import type {
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanError,
  IAutoMovieHumanParameters,
  IAutoMovieHumanPose,
  IAutoMovieHumanSurveyPrior,
  IAutoMovieResult,
} from "@automovie/interface";

import { admitHumanParameters } from "../../internal/parameter-resolution/admitHumanParameters";
import { decodeHumanParameters } from "../../internal/parameter-resolution/decodeHumanParameters";
import { estimateHumanBody } from "../../internal/parameter-resolution/estimateHumanBody";
import { listHumanParameterLimits } from "../../internal/parameter-resolution/listHumanParameterLimits";
import { replayHumanParameters } from "../../internal/parameter-resolution/replayHumanParameters";
import { resolveHumanParameters } from "../../internal/parameter-resolution/resolveHumanParameters";
import { restoreHumanBodyEstimate } from "../../internal/parameter-resolution/restoreHumanBodyEstimate";

/** Human observations, neutral identity and survey inference before surface generation. */
export namespace AutoMovieHumanParameters {
  /** An estimated right-side or whole-body observation in millimetres. */
  export interface IPrediction {
    /** Measurement site and protocol as defined in IAutoMovieHumanBodyAnatomy. */
    readonly key: Exclude<keyof IAutoMovieHumanBodyAnatomy, "sex" | "stature">;
    /**
     * Conditional mean in millimetres.
     *
     * @exclusiveMinimum 0
     */
    readonly value: number;
    /** US Army working database. Each sex has a separate fit. */
    readonly survey: "ANSUR 1988" | "ANSUR II";
    /** Source measurement column or difference of columns. */
    readonly column: string;
    /**
     * Number of working-database records used for fitting.
     *
     * @type int64
     * @minimum 1
     */
    readonly samples: number;
    /**
     * Number of held-out predictions inside the size support region.
     *
     * @type int64
     * @minimum 1
     */
    readonly validation: number;
    /**
     * Ten-fold root mean squared prediction error in millimetres.
     *
     * @minimum 0
     */
    readonly rmseMm: number;
    /**
     * Empirical 95th percentile of absolute prediction error in millimetres.
     *
     * @minimum 0
     */
    readonly p95Mm: number;
  }

  /** A field for which no supported estimate was available. */
  export interface IUnresolved {
    readonly key: keyof IAutoMovieHumanBodyAnatomy;
    /** Missing model or covariates, survey limits or disagreement. */
    readonly reason: "unmodelled" | "covariates" | "age" | "size" | "conflict";
  }

  /** Survey observations, prediction evidence and unsupported sites. */
  export interface IBodyEstimate {
    /**
     * Author field names, units and observation protocols.
     *
     * @type int64
     * @minimum 1
     */
    readonly schema: number;
    /**
     * Survey inference revision.
     *
     * @type int64
     * @minimum 1
     */
    readonly policy: number;
    /** Only supplied observations belong in an author record. */
    readonly observed: Readonly<IAutoMovieHumanBodyAnatomy>;
    /** Separate covariates used for the fit. */
    readonly prior: IAutoMovieHumanSurveyPrior;
    /** Per-site estimates, each bound to its survey and validation population. */
    readonly inferred: readonly IPrediction[];
    /** Omitted sites with no usable estimate. */
    readonly missing: readonly IUnresolved[];
    /** Exact revisioned replay document for {@link restoreBodyEstimate}. */
    readonly identity: string;
  }

  /**
   * Estimate absent body measures from sex, stature and mass or BMI.
   *
   * Uses sex-specific US Army working databases. Age gates eligibility and
   * does not change the conditional mean. Each model requires an observed
   * age group and a stature and mass inside the survey support ellipse.
   * Prediction errors apply to that survey population. They cannot establish
   * the anatomy of an individual or the accuracy in a different population.
   * The error summaries pool all eligible sizes within a survey and sex.
   * The separate fits may mix 1988 and ANSUR II sites. They model no joint
   * covariance. Only the natural waist and stylion tape bounds and the
   * posterior crotch subarc are checked across observations and estimates.
   *
   * Supplied measurements take precedence. Findings follow body declaration
   * order, then age and the selected mass descriptor. Invalid observations fail with a
   * null value. Unsupported estimates remain absent and appear in missing.
   */
  export function estimateBody(
    standard: IAutoMovieHumanBodyAnatomy,
    prior: IAutoMovieHumanSurveyPrior,
  ): IAutoMovieResult<IBodyEstimate, IAutoMovieHumanError, null> {
    return estimateHumanBody(standard, prior);
  }

  /**
   * Restore the exact identity returned by {@link estimateBody}.
   *
   * Checks the measurement and inference revisions, then repeats inference
   * from the saved observations and covariates. Rejects any difference in
   * the canonical document, including changed predictions or error summaries.
   */
  export function restoreBodyEstimate(
    identity: string,
  ): IAutoMovieResult<IBodyEstimate, IAutoMovieHumanError, null> {
    return restoreHumanBodyEstimate(identity);
  }

  /** A detached, recursively frozen record and its exact author identity. */
  export interface IAdmission {
    /** Supplied fields only, with omitted observations left absent. */
    readonly parameters: Readonly<IAutoMovieHumanParameters>;

    /**
     * Versioned JSON in schema order, with signed zero normalized to zero.
     *
     * Restore with {@link restore}. A generated surface also depends on the
     * construction request, its resolution and any separate survey inputs.
     */
    readonly identity: string;
  }

  /** Author observations and their interpretation under one survey policy. */
  export interface IResolution {
    /** Save author.identity and estimate.identity to replay without pose. */
    readonly author: IAdmission;
    /** Observed body sites, prediction errors and unresolved sites. */
    readonly estimate: IBodyEstimate;
    /** Neutral input with accepted predictions added at missing body sites. */
    readonly parameters: Readonly<Omit<IAutoMovieHumanParameters, "pose">>;
    /** Body resolver defaults fill remaining gaps only in this projection. */
    readonly measures: Readonly<IAutoMovieHumanBodyMeasures>;
    /** Detached clinical channels, absent when no pose was requested. */
    readonly pose?: Readonly<IAutoMovieHumanPose>;
  }

  /**
   * Resolve full measurements without promoting defaults to observations.
   *
   * Supplied body observations override the estimates of {@link estimateBody}.
   * Head, extremities, appearance and pigmentation retain their own fields.
   * Pose uses nominal joint ranges and the jaw and tongue input domains.
   * Person-specific jaw trajectories require a registered rig.
   *
   * Findings follow body, prior, remaining neutral groups and pose, then
   * undeclared top-level fields. Invalid inputs yield a null value.
   * To repeat neutral resolution, pass both identities to {@link replay}.
   */
  export function resolve(
    parameters: IAutoMovieHumanParameters,
    prior: IAutoMovieHumanSurveyPrior,
  ): IAutoMovieResult<IResolution, IAutoMovieHumanError, null> {
    return resolveHumanParameters(parameters, prior);
  }

  /**
   * Check neutral measurements and preserve their supplied values.
   *
   * The caller supplies a well-typed record. Use {@link decode} for
   * external documents whose field types and categories are unknown.
   *
   * Rejects pose, measurements outside their domains and contradictory
   * observations at shared sites. Checks with valid inputs continue after
   * unrelated failures. Findings follow field declaration order and then
   * undeclared keys in UTF-16 order within each group. Construction may
   * impose further constraints.
   * Returns a null value on failure. No priors or meshes are evaluated.
   */
  export function admit(
    parameters: IAutoMovieHumanParameters,
  ): IAutoMovieResult<IAdmission, IAutoMovieHumanError, null> {
    return admitHumanParameters(parameters);
  }

  /**
   * List the smallest and largest value that {@link admit} accepts for each
   * numeric field, in the unit of the field.
   *
   * @param group Path of a group, such as `"head"`. Its fields are then named
   *   from there, such as `"face.mouth.width"`. Omit it for all fields.
   */
  export function limits(
    group: string = "",
  ): Readonly<Record<string, { readonly minimum: number; readonly maximum: number }>> {
    return listHumanParameterLimits(group);
  }

  /**
   * Read a raw neutral JSON document under the same rules as admit. Choose
   * `auto` to also accept a saved identity. A schema or parameters key
   * requires the complete versioned envelope.
   *
   * Rejects invalid JSON, missing required fields, undeclared keys and values
   * outside the field grammar. Returns a null value on failure.
   */
  export function decode(
    text: string,
    format: "raw" | "auto" = "raw",
  ): IAutoMovieResult<IAdmission, IAutoMovieHumanError, null> {
    return decodeHumanParameters(text, format);
  }

  /** Restore matching neutral observations and survey estimates, applying the survey once. */
  export function replay(
    authorIdentity: string,
    estimateIdentity: string,
  ): IAutoMovieResult<IResolution, IAutoMovieHumanError, null> {
    return replayHumanParameters(authorIdentity, estimateIdentity);
  }

  /**
   * Recover one saved author identity.
   *
   * Checks the measurement revision before decoding observations. No survey
   * policy applies to author input. A raw author document uses {@link decode}.
   */
  export function restore(
    identity: string,
  ): IAutoMovieResult<IAdmission, IAutoMovieHumanError, null> {
    return decodeHumanParameters(identity, "saved");
  }
}
