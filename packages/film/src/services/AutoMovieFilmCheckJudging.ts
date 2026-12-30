import type {
  IAutoMovieDeliveryContentAudit,
  IAutoMovieProductionCheck,
  IAutoMovieProductionCheckDelivery,
  IAutoMovieProductionCheckReview,
} from "@automovie/interface";

import { judgeControls } from "../internal/check-judging/judgeControls";
import { judgeDelivery } from "../internal/check-judging/judgeDelivery";
import { judgeReview } from "../internal/check-judging/judgeReview";

/**
 * Judge film review and delivery checks by records and digests that the caller
 * has already read.
 *
 * Nothing here reads a file, so the same records yield the same verdict
 * everywhere.
 */
export namespace AutoMovieFilmCheckJudging {
  /** The state of a check, what to tell of it, and the record that shows it. */
  export type IVerdict = Pick<
    IAutoMovieProductionCheck.IResult,
    "state" | "message" | "evidence"
  >;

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
     * How much of a film one observation of the recorded activity covers, or
     * `null` when none is recorded.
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
  export interface IResolvedCut
    extends IAutoMovieProductionCheck.IReviewOccurrence {
    readonly success: true;
  }

  /** No single entry owns the frames. */
  export interface IUnassignedCut {
    readonly success: false;
  }

  /**
   * Judge whether a named person observed the required frames of the present
   * file as required.
   *
   * @throws When the check names an empty interval, a negative frame or a
   *   non-integer bound.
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

    /**
     * The control record, or `null` when no record was supplied.
     *
     * When `check.controls` requests passes and `controls` is `null`, the
     * verdict is `unobserved` with `check.report` as evidence.
     */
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
    readonly source: Pick<
      IAutoMovieDeliveryContentAudit.ISource,
      "sha256"
    > | null;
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

  /** A control record and the movie that it has to belong to. */
  export interface IControlsProps {
    readonly subject: string;

    /** Lowercase SHA-256 of the movie. */
    readonly sha256: string;
    readonly expected: IDeliveryAudit["expected"];

    /** Every frame of the movie in order. */
    readonly frames: readonly IDeliveredFrame[];
    readonly controls: IDeliveredControls;

    /** The required passes, each once. */
    readonly passes: readonly string[];
  }

  /**
   * Judge whether the latest render published the movie that now stands beside
   * its report, free of findings and with complete records of the required
   * controls.
   *
   * A failed render fails, also beside an earlier movie. Missing required
   * controls yield `unobserved` with `check.report` as evidence. The control
   * record vouches for the digests that it lists; image files themselves are
   * not compared here.
   */
  export function delivery(props: IDeliveryProps): IVerdict {
    return judgeDelivery(props);
  }

  /**
   * Judge whether a control record belongs to a movie and lists every frame of
   * the required passes.
   */
  export function controls(props: IControlsProps): IVerdict {
    return judgeControls(props);
  }
}
