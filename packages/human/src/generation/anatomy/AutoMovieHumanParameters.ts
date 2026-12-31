import type {
  AutoMovieHumanSex,
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanDesign,
  IAutoMovieHumanError,
  IAutoMovieHumanParameters,
  IAutoMovieHumanSurveyPrior,
  IAutoMovieResult,
} from "@automovie/interface";

import type { HumanMeasureName } from "../../internal/measure-estimate/HumanMeasureName";
import { createHumanPerson } from "../../internal/measure-estimate/createHumanPerson";
import { admitHumanParameters } from "../../internal/parameter-resolution/admitHumanParameters";
import { decodeHumanParameters } from "../../internal/parameter-resolution/decodeHumanParameters";
import { estimateHumanBody } from "../../internal/parameter-resolution/estimateHumanBody";
import { listHumanParameterLimits } from "../../internal/parameter-resolution/listHumanParameterLimits";
import { listHumanParameterUnits } from "../../internal/parameter-resolution/listHumanParameterUnits";
import { replayHumanParameters } from "../../internal/parameter-resolution/replayHumanParameters";
import { resolveHumanParameters } from "../../internal/parameter-resolution/resolveHumanParameters";
import { restoreHumanBodyEstimate } from "../../internal/parameter-resolution/restoreHumanBodyEstimate";
import { restoreHumanParameters } from "../../internal/parameter-resolution/restoreHumanParameters";
import type { IAutoMovieHumanPartFactories } from "../../model";

/** Human observations, neutral identity and survey inference before surface generation. */
export namespace AutoMovieHumanParameters {
  /** Few measures that make a person. All others are the most likely ones under these. */
  export interface IRecord {
    readonly sex: AutoMovieHumanSex;

    /** Measures as they were taken, in millimetres, and the mass in kilograms, which the whole body then shows. */
    readonly measures?: Readonly<Partial<Record<HumanMeasureName, number>>>;

    /**
     * Share of all people of the sex that lie under this person, above 0 and below 1. Each
     * holds among those who have the measures before it, so `{ stature: 0.05, mass: 0.5 }` is
     * a short person of the usual mass for that height.
     */
    readonly percentiles?: Readonly<Partial<Record<HumanMeasureName, number>>>;

    /**
     * Weight on the scale in kilograms. It goes with the person and changes no measure.
     * Omitted, it is the most likely one.
     *
     * @exclusiveMinimum 0
     */
    readonly massKg?: number;

    /** Share by which the right hand, foot, eye and ear are larger than the left ones. Omitted, both sides are alike. */
    readonly apart?: number;
  }

  /** What a `human` declaration states of a person, ready to be spread into it. */
  export interface IPerson {
    readonly massKg: number;
    readonly parameters: IAutoMovieHumanParameters;
  }

  /**
   * Complete a person from a few measures or percentiles, such as a woman at the
   * 5th percentile of the stature.
   *
   * The survey is that of {@link estimateBody}: adults of the US Army. A stature of a
   * child gives the proportions of an adult on the same straight lines.
   */
  export function fromRecord(record: IRecord): IPerson {
    return createHumanPerson(record);
  }

  /** An estimated right-side or whole-body observation in millimetres. */
  export interface IPrediction {
    /** Measurement site and protocol as defined in IAutoMovieHumanBodyAnatomy. */
    readonly key: Exclude<keyof IAutoMovieHumanBodyAnatomy, "sex">;
    /**
     * Conditional mean in millimetres.
     *
     * @exclusiveMinimum 0
     */
    readonly value: number;
    /**
     * Standard deviation of this measure among adults of the same sex with the
     * same known measures, in millimetres.
     *
     * @minimum 0
     */
    readonly deviationMm: number;
  }

  /** A field for which no supported estimate was available. */
  export interface IUnresolved {
    readonly key: keyof IAutoMovieHumanBodyAnatomy;
    /** No survey took it, sex or covariates are missing, or an observation contradicts it. */
    readonly reason: "unmodelled" | "covariates" | "conflict";
  }

  /** Survey observations, predictions and sites without one. */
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
    /** Separate covariates used for the fit, or `null` where they could not be read and nothing was estimated. */
    readonly prior: IAutoMovieHumanSurveyPrior | null;
    /** Per-site estimates, each with its deviation. */
    readonly inferred: readonly IPrediction[];
    /** Omitted sites with no usable estimate. */
    readonly missing: readonly IUnresolved[];
    /** Exact revisioned replay document for {@link restoreBodyEstimate}. */
    readonly identity: string;
  }

  /**
   * Estimate absent body measures from sex, mass or BMI and every supplied measure.
   *
   * The measures of adults vary together, and an absent one is the mean among
   * people who share the known ones. So any known measure improves the others,
   * and the estimates of one person belong together. The deviation tells how far
   * such people lie from the estimate. It holds for the surveyed population of
   * the US Army and does not establish the anatomy of an individual.
   *
   * A measure more than three deviations from the mean of its sex, or an age
   * outside of 17 to 58 years, is named in a warning and still estimated from.
   * The natural waist and stylion tape bounds and the posterior crotch subarc
   * are checked across observations and estimates.
   *
   * Supplied measurements take precedence. Findings follow body declaration
   * order, then age and the selected mass descriptor. A failure still has its
   * estimate: a number outside its range counts as the nearest admitted one, an
   * observation that cannot be read or contradicts an earlier one as missing.
   * Covariates that cannot be read predict nothing, and `prior` is then `null`.
   * A measure that no survey took remains absent and appears in missing.
   */
  export function estimateBody(
    standard: IAutoMovieHumanBodyAnatomy,
    prior: IAutoMovieHumanSurveyPrior,
  ): IAutoMovieResult<IBodyEstimate, IAutoMovieHumanError> {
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

  /** One resolved design target. The path names the winning input row. */
  export interface IProportion extends IAutoMovieHumanDesign.ISite {
    readonly path: string;
    readonly neutralMm: number;
    /** Absent if the request depends on a cycle or exceeds the numeric range. */
    readonly requestedMm?: number;
    readonly achievedMm: number;
  }

  /** Author observations and their interpretation under one survey policy. */
  export interface IResolution {
    /** Save author.identity and estimate.identity to replay. */
    readonly author: IAdmission;
    /** Observed body sites, prediction errors and unresolved sites. */
    readonly estimate: IBodyEstimate;
    /**
     * Source of each facial profile constraint before surface fitting.
     * Observations retain their millimetres in author.parameters.head.
     * Estimates use the local anatomical law when the head is drawn.
     */
    readonly headProfile: Readonly<Record<
      "cheekHeight" | "cheekProminence" | "chinWidth" | "browProjection" | "bridgeBreadth" | "cheekFullness",
      "observed" | "estimated"
    >>;
    /** Effective construction input. Reuse it directly without applying the design twice. */
    readonly parameters: Readonly<IAutoMovieHumanParameters>;
    /** Body resolver defaults fill remaining gaps only in this projection. */
    readonly measures: Readonly<IAutoMovieHumanBodyMeasures>;
    /** Effective targets in declaration order, left before right for a pair. */
    readonly proportions?: readonly IProportion[];
  }

  /**
   * Resolve full measurements without promoting defaults to observations.
   *
   * Supplied body observations override the estimates of {@link estimateBody}.
   * Design rows apply after inference. A pin or incompatible relation keeps
   * the neutral measure beside a finding. Author and estimate retain the
   * original measurements. Without a design, all other fields pass through.
   *
   * Findings follow body, prior and the remaining groups, then undeclared
   * top-level fields. A failure still has its resolution, mended as
   * {@link admit} and {@link estimateBody} describe.
   * To repeat a resolution, pass both identities to {@link replay}.
   */
  export function resolve(
    parameters: IAutoMovieHumanParameters,
    prior: IAutoMovieHumanSurveyPrior,
    factories?: IAutoMovieHumanPartFactories,
  ): IAutoMovieResult<IResolution, IAutoMovieHumanError, IResolution | null> {
    return resolveHumanParameters(parameters, prior, factories);
  }

  /**
   * Check neutral measurements and preserve their supplied values.
   *
   * The caller supplies a well-typed record. Use {@link decode} for
   * external documents whose field types and categories are unknown.
   *
   * Reports measurements outside their domains and contradictory
   * observations at shared sites. Findings follow field declaration order and
   * then undeclared keys in UTF-16 order within each group. Construction may
   * impose further constraints. No priors or meshes are evaluated.
   *
   * A failure still has its admission, whose record is mended and decodes again
   * without a finding. A number outside its range takes the nearest admitted
   * one. An optional field that cannot be read is left out, and a required one
   * takes that of the average person of the same sex. An optional group with a
   * required field that the average person does not state is left out as a whole.
   * Of optional fields that contradict each other the first in declaration order
   * stays. An undeclared key is left out.
   */
  export function admit(
    parameters: IAutoMovieHumanParameters,
    factories?: IAutoMovieHumanPartFactories,
  ): IAutoMovieResult<IAdmission, IAutoMovieHumanError, IAdmission | null> {
    return admitHumanParameters(parameters, false, undefined, factories);
  }

  /**
   * List the smallest and largest value of each numeric field whose meaning
   * bounds it, such as an angle or a share. A length has no such limit: every
   * positive one is admitted, and {@link resolve} warns of an unusual one.
   *
   * @param group Path of a group, such as `"head"`. Its fields are then named
   *   from there, such as `"face.nose.nostrilAngle"`. Omit it for all fields.
   */
  export function limits(
    group: string = "",
  ): Readonly<Record<string, { readonly minimum: number; readonly maximum: number }>> {
    return listHumanParameterLimits(group);
  }

  /**
   * List the unit of each length, angle and index. A field without
   * an entry, such as a density, names its unit in its own description.
   *
   * @param group Path of a group, as {@link limits} takes it.
   */
  export function units(
    group: string = "",
  ): Readonly<Record<string, "millimetre" | "degree" | "percent" | "ratio">> {
    return listHumanParameterUnits(group);
  }

  /**
   * Read a raw neutral JSON document under the same rules as admit. Choose
   * `auto` to also accept a saved identity. A schema or parameters key marks
   * its versioned envelope. A schema version 1 identity maps its legacy
   * `appearance.skin.{freckles,moles,acne}` and flat `head.face.eyeGlobe` to
   * their version 2 fields beside the `$.schema` finding.
   *
   * Reports invalid JSON, missing required fields, undeclared keys and values
   * outside the field grammar. A failure has the mended admission of
   * {@link admit}. It is `null` only where the text is no JSON or no record.
   */
  export function decode(
    text: string,
    format: "raw" | "auto" = "raw",
    factories?: IAutoMovieHumanPartFactories,
  ): IAutoMovieResult<IAdmission, IAutoMovieHumanError, IAdmission | null> {
    return decodeHumanParameters(text, format, factories);
  }

  /**
   * Restore matching neutral observations and survey estimates, applying the
   * survey once. Requires the current schema and inference policy; to upgrade
   * an older saved person, open it with {@link decode} (`"auto"`) and run
   * {@link resolve}.
   */
  export function replay(
    authorIdentity: string,
    estimateIdentity: string,
    factories?: IAutoMovieHumanPartFactories,
  ): IAutoMovieResult<IResolution, IAutoMovieHumanError, null> {
    return replayHumanParameters(authorIdentity, estimateIdentity, factories);
  }

  /**
   * Recover one saved author identity.
   *
   * Checks the measurement revision before decoding observations. No survey
   * policy applies to author input. Returns a null value where the saved text no
   * longer says the same person. {@link decode} reads that person all the same.
   */
  export function restore(
    identity: string,
    factories?: IAutoMovieHumanPartFactories,
  ): IAutoMovieResult<IAdmission, IAutoMovieHumanError, null> {
    return restoreHumanParameters(identity, factories);
  }
}
