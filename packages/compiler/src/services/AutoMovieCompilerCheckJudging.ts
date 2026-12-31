import { AutoMovieFilmCheckJudging } from "@automovie/film";
import type {
  IAutoMovieProductionCheck,
  IAutoMovieProductionCheckCapture,
  IAutoMovieProductionCheckMeasurement,
} from "@automovie/interface";

import { admitMeasurement } from "../internal/check-judging/admitMeasurement";
import { judgeMeasurement } from "../internal/check-judging/judgeMeasurement";
import { judgeReceipt } from "../internal/check-judging/judgeReceipt";
import * as prepareCaptureModule from "../internal/check-judging/prepareCapture";

/**
 * Judge the checks of a production by records and digests that the caller has read.
 *
 * Nothing here reads a file, so the same records give the same verdict everywhere.
 */
export namespace AutoMovieCompilerCheckJudging {
  /** The state of a check, what to tell of it, and the record that shows it. */
  export type IVerdict = Pick<
    IAutoMovieProductionCheck.IResult,
    "state" | "message" | "evidence"
  >;

  /** A capture check and the record that it reads. */
  export interface ICaptureRequest {
    readonly check: IAutoMovieProductionCheckCapture;

    /** The parsed record of the capture, whatever it holds. */
    readonly record: unknown;
  }

  /** A capture check with the bytes of its stills. */
  export interface ICaptureProps extends ICaptureRequest {
    /**
     * Lowercase SHA-256 of each still that {@link stills} names, by its name, or
     * `null` for one that is no longer there.
     */
    readonly digests: ReadonlyMap<string, string | null>;
  }

  /**
   * Name the stills whose bytes decide a capture check.
   *
   * They are the drawn cells of the chosen times with checked coverage, each once and in
   * record order. The list is empty when the record settles the check without its stills.
   */
  export function stills(props: ICaptureRequest): readonly string[] {
    return prepareCaptureModule.prepareCapture(props).stills;
  }

  /** A selection and the verdict that the bytes of that same selection decide. */
  export interface IPreparedCapture {
    readonly stills: readonly string[];
    judge(digests: ReadonlyMap<string, string | null>): IVerdict;
  }

  /** Select once when reading the stills and judging the same immutable capture. */
  export function prepareCapture(props: ICaptureRequest): IPreparedCapture {
    return prepareCaptureModule.prepareCapture(props);
  }

  /**
   * Judge one diagnostic of a capture record at the chosen times.
   *
   * A second needs one cell. An interval of frames needs a drawn cell with checked coverage and
   * unchanged bytes for each frame. The audit of a capture does not tell its cells apart, so a
   * record that mixes views or passes at those times is `unobserved`. So is a finding that is
   * not confirmed or lies beside them.
   */
  export function capture(props: ICaptureProps): IVerdict {
    return prepareCaptureModule.prepareCapture(props).judge(props.digests);
  }

  export type IReviewProps = AutoMovieFilmCheckJudging.IReviewProps;
  export type IReviewRecord = AutoMovieFilmCheckJudging.IReviewRecord;
  export type IMissingRecord = AutoMovieFilmCheckJudging.IMissingRecord;
  export type IDamagedRecord = AutoMovieFilmCheckJudging.IDamagedRecord;
  export type IReviewedRecord = AutoMovieFilmCheckJudging.IReviewedRecord;
  export type IObservation = AutoMovieFilmCheckJudging.IObservation;
  export type IRequestedSpan = AutoMovieFilmCheckJudging.IRequestedSpan;
  export type IObservedFrames = AutoMovieFilmCheckJudging.IObservedFrames;
  export type IResolvedCut = AutoMovieFilmCheckJudging.IResolvedCut;
  export type IUnassignedCut = AutoMovieFilmCheckJudging.IUnassignedCut;

  /**
   * Judge whether a named person observed the required frames of the present file as required.
   *
   * @throws When the check names an empty interval or a negative frame.
   */
  export function review(props: IReviewProps): IVerdict {
    return AutoMovieFilmCheckJudging.review(props);
  }

  export type IDeliveryProps = AutoMovieFilmCheckJudging.IDeliveryProps;
  export type IDeliveryReading = AutoMovieFilmCheckJudging.IDeliveryReading;
  export type IDeliveryRead = AutoMovieFilmCheckJudging.IDeliveryRead;
  export type IDeliveryUnread = AutoMovieFilmCheckJudging.IDeliveryUnread;
  export type IDeliveryReport = AutoMovieFilmCheckJudging.IDeliveryReport;
  export type IDeliveryAudit = AutoMovieFilmCheckJudging.IDeliveryAudit;
  export type IDeliveryFailure = AutoMovieFilmCheckJudging.IDeliveryFailure;
  export type IDeliveredFrame = AutoMovieFilmCheckJudging.IDeliveredFrame;
  export type IDeliveredMovie = AutoMovieFilmCheckJudging.IDeliveredMovie;
  export type IDeliveredControls = AutoMovieFilmCheckJudging.IDeliveredControls;

  /**
   * Judge whether the latest render published the movie that now stands beside its report, free
   * of findings and with complete records of the required controls.
   *
   * A failed render fails, also beside an earlier movie. The control record vouches for the
   * digests that it lists. The image files themselves are not compared.
   */
  export function delivery(props: IDeliveryProps): IVerdict {
    return AutoMovieFilmCheckJudging.delivery(props);
  }

  /** The unit and the inclusive bounds of a measurement. */
  export type IMeasurementCriterion = Pick<
    IAutoMovieProductionCheckMeasurement,
    "unit" | "minimum" | "maximum"
  >;

  /**
   * Refuse a measurement that no number can decide: one without a unit or a bound, or with the
   * minimum above the maximum.
   *
   * @returns `null` when it can be measured.
   */
  export function criterion(check: IMeasurementCriterion): IVerdict | null {
    return admitMeasurement(check);
  }

  /** Pass a value within the bounds. A value that is no number fails. */
  export function measurement(
    check: IMeasurementCriterion,
    value: number,
  ): IVerdict {
    return judgeMeasurement(check, value);
  }

  /** The kept result of a run beside what a run would be now. */
  export interface IReceiptProps {
    /** `null` when no run was kept. */
    readonly receipt: IReceiptIdentity | null;
    readonly current: IReceiptIdentity;
    readonly text: IReceiptText;
  }

  /** What a kept result answers for. */
  export interface IReceiptIdentity {
    /** The number of the form in which it was kept. */
    readonly format: number;

    /** Digest of the check and of all its inputs. */
    readonly signature: string;
  }

  /** The words of the messages about a run. */
  export interface IReceiptText {
    /** What a run is called, such as `measurement`. */
    readonly operation: string;

    /** The kept result no longer answers the check. */
    readonly stale: string;
  }

  /**
   * Judge whether a kept result still answers its check.
   *
   * @returns `null` when it does, so that its own outcome counts.
   */
  export function receipt(props: IReceiptProps): IVerdict | null {
    return judgeReceipt(props);
  }
}
