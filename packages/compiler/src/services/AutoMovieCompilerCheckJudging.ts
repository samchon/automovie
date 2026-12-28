import type {
  IAutoMovieDeliveryContentAudit,
  IAutoMovieProductionCheck,
  IAutoMovieProductionCheckCapture,
  IAutoMovieProductionCheckDelivery,
  IAutoMovieProductionCheckMeasurement,
  IAutoMovieProductionCheckReview,
} from "@automovie/interface";

import { admitMeasurement } from "../internal/check-judging/admitMeasurement";
import { judgeCapture } from "../internal/check-judging/judgeCapture";
import { judgeDelivery } from "../internal/check-judging/judgeDelivery";
import { judgeMeasurement } from "../internal/check-judging/judgeMeasurement";
import { judgeReceipt } from "../internal/check-judging/judgeReceipt";
import { judgeReview } from "../internal/check-judging/judgeReview";
import { listCaptureStills } from "../internal/check-judging/listCaptureStills";
import { prepareCapture as prepare } from "../internal/check-judging/prepareCapture";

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
    return listCaptureStills(props);
  }

  /** A selection and the verdict that the bytes of that same selection decide. */
  export interface IPreparedCapture {
    readonly stills: readonly string[];
    judge(digests: ReadonlyMap<string, string | null>): IVerdict;
  }

  /** Select once when reading the stills and judging the same immutable capture. */
  export function prepareCapture(props: ICaptureRequest): IPreparedCapture {
    return prepare(props);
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
    return judgeCapture(props);
  }

  /** A review check and what was read of its observation. */
  export interface IReviewProps {
    readonly check: IAutoMovieProductionCheckReview;
    readonly record: IReviewRecord;
  }

  /** The observation of a review check, or why there is none. */
  export type IReviewRecord =
    | IMissingRecord
    | IDamagedRecord
    | IReviewedRecord;

  /** No record was written. */
  export interface IMissingRecord {
    readonly type: "missing";
  }

  /** A record that cannot be read. */
  export interface IDamagedRecord {
    readonly type: "damaged";

    /** What is wrong with it, without a final period. */
    readonly reason: string;
  }

  /** A valid observation beside the present state of the required file. */
  export interface IReviewedRecord {
    readonly type: "reviewed";
    readonly observation: IObservation;

    /** Whether the observation names the file that the check requires. */
    readonly sameFile: boolean;

    /** Lowercase SHA-256 of that file now, or `null` when it is gone. */
    readonly sha256: string | null;

    /**
     * How much of a film one observation of the recorded activity covers, or `null` when none
     * is recorded.
     */
    readonly span: "frame" | "interval" | null;

    /** Whether a decision is recorded that accepts what was seen. */
    readonly accepts: boolean;
  }

  /** What a reviewer reported of a file. */
  export interface IObservation {
    readonly subject: string;

    /** Lowercase SHA-256 of the file that was observed. */
    readonly sha256: string;
    readonly note: string;
    readonly reviewer: string | null;
    readonly decision: string | null;
    readonly viewed: string | null;
    readonly requested: IRequestedSpan;
    readonly observed: IObservedFrames | null;
    readonly cut: IResolvedCut | IUnassignedCut;
  }

  /** The film seconds that a reviewer selected. */
  export interface IRequestedSpan {
    readonly from: number;

    /** Excluded end, or `null` for one second. */
    readonly to: number | null;
  }

  /** The decoded frames of that selection, from the first up to the end. */
  export interface IObservedFrames {
    readonly firstFrame: number;
    readonly endFrame: number;
    readonly start: IAutoMovieDeliveryContentAudit.ITimestamp;
    readonly end: IAutoMovieDeliveryContentAudit.ITimestamp;
  }

  /** The one entry of the edit that owns the frames. */
  export interface IResolvedCut extends IAutoMovieProductionCheck.IReviewOccurrence {
    readonly success: true;
  }

  /** No single entry owns the frames. */
  export interface IUnassignedCut {
    readonly success: false;
  }

  /**
   * Judge whether a named person observed the required frames of the present file as required.
   *
   * @throws When the check names an empty interval or a negative frame.
   */
  export function review(props: IReviewProps): IVerdict {
    return judgeReview(props);
  }

  /** A delivery check and what was read of its report and files. */
  export interface IDeliveryProps {
    readonly check: IAutoMovieProductionCheckDelivery;
    readonly reading: IDeliveryReading;

    /** The movie that the report published, or `null` when it published none. */
    readonly movie: IDeliveredMovie | null;

    /** Name of an earlier movie that is still there, or `null`. */
    readonly previous: string | null;

    /** The control record, or `null` when the check requires no controls. */
    readonly controls: IDeliveredControls | null;
  }

  /** The report of the latest render, or why it cannot be used. */
  export type IDeliveryReading = IDeliveryRead | IDeliveryUnread;

  /** A report whose fields have their types. */
  export interface IDeliveryRead {
    readonly success: true;
    readonly report: IDeliveryReport;
  }

  /** A report that is absent or cannot be read. */
  export interface IDeliveryUnread {
    readonly success: false;

    /** `missing` when no render wrote one, otherwise what is wrong. */
    readonly type: "missing" | "damaged" | "other-format";

    /** The report and what is wrong with it, without a final period. */
    readonly reason: string;
  }

  /** What a delivery check reads of a render report. */
  export interface IDeliveryReport {
    readonly subject: string | null;
    readonly status: "published" | "blocked" | "failed";
    readonly video: string | null;

    /** Lowercase SHA-256 of the movie as it was audited. */
    readonly source: Pick<IAutoMovieDeliveryContentAudit.ISource, "sha256"> | null;
    readonly frames: readonly IDeliveredFrame[];
    readonly delivery: IDeliveryAudit | null;
    readonly findings?: readonly string[];
    readonly failure?: IDeliveryFailure;
  }

  /** The clock that a movie was commissioned with. */
  export interface IDeliveryAudit {
    readonly expected: Pick<
      IAutoMovieDeliveryContentAudit.IPropsExpected,
      "frameCount" | "frameRate"
    >;
  }

  /** Why a render published nothing. */
  export interface IDeliveryFailure {
    readonly message: string;
  }

  /** One drawn frame and its film second. */
  export interface IDeliveredFrame {
    readonly index: number;
    readonly seconds: number;
  }

  /** The published movie as it is now. */
  export interface IDeliveredMovie {
    /** Its name in messages. */
    readonly file: string;

    /** Lowercase SHA-256 of its bytes, or `null` when it is gone. */
    readonly sha256: string | null;
  }

  /** The control record beside a movie. */
  export interface IDeliveredControls {
    /** Its name in messages. */
    readonly file: string;

    /** Whether it is there and is JSON. */
    readonly found: boolean;

    /** The parsed record, whatever it holds. */
    readonly value: unknown;
  }

  /**
   * Judge whether the latest render published the movie that now stands beside its report, free
   * of findings and with complete records of the required controls.
   *
   * A failed render fails, also beside an earlier movie. The control record vouches for the
   * digests that it lists. The image files themselves are not compared.
   */
  export function delivery(props: IDeliveryProps): IVerdict {
    return judgeDelivery(props);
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
