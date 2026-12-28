import { applyCandidate } from "../internal/candidate/applyCandidate";
import { rateCandidates } from "../internal/candidate/rateCandidates";
import { readCandidateOutcome } from "../internal/candidate/readCandidateOutcome";
import { updateCandidateRecord } from "../internal/candidate/updateCandidateRecord";
import type { IAutoMovieHostCandidateChange } from "./IAutoMovieHostCandidateChange";
import type { IAutoMovieHostCandidateRate } from "./IAutoMovieHostCandidateRate";
import type { IAutoMovieHostCandidateRecord } from "./IAutoMovieHostCandidateRecord";

/** Record and rate the first candidate of commissioned production outputs. */
export namespace AutoMovieHostCandidate {
  /** Any other presented file, such as a screenplay or an asset. */
  export interface IFileSource {
    type: "file";

    /** Project-relative path of the file. */
    file: string;
  }

  /** A published render, read from its `render-report.json`. */
  export interface IReportSource {
    type: "report";

    /** Project-relative path of the render report. */
    report: string;
  }

  /** The presented bytes of a render or of any other file. */
  export type ISource = IReportSource | IFileSource;

  /** Open, add a request to or complete one output's record. */
  export interface IChange {
    type: "change";

    /** The commissioned output's name. */
    output: string;

    /** The step to apply. */
    change: Exclude<
      IAutoMovieHostCandidateChange,
      IAutoMovieHostCandidateChange.IPresent
    >;
  }

  /** Present the first candidate of one output from its file. */
  export interface IPresent {
    type: "present";

    /** The commissioned output's name. */
    output: string;

    /** Where the presented bytes come from. */
    source: ISource;

    /** The director's own observation of the candidate. */
    observed: IAutoMovieHostCandidateRecord.IObservation;

    /** The director's recorded decision. */
    decision: string;

    /** Evidence still unresolved at presentation. */
    unresolved: string[];

    /** Recorded cost of producing the candidate; null when unrecorded. */
    cost: IAutoMovieHostCandidateRecord.ICost | null;

    /**
     * ISO 8601 UTC instant of presentation.
     *
     * @format date-time
     */
    at: string;
  }

  /** Compute correction rates over record files. */
  export interface IRate {
    type: "rate";

    /** Paths of the sample's record files. */
    records: string[];
  }

  /** One candidate record operation. */
  export type IOperation = IChange | IPresent | IRate;

  export interface IRunProps {
    readonly root: string;
    readonly operation: IOperation;

    /** Stops the operation before the record is replaced. */
    readonly signal?: AbortSignal;
  }

  /** Stored record and its resulting status. */
  export interface IChangeReceipt {
    /** Path of the updated candidate record. */
    record: string;
    /** Outcome after recording the change. */
    outcome: IAutoMovieHostCandidateRecord.Outcome;
  }

  /** Apply a dated operation or compute rates for stored records. */
  export async function run(
    props: IRunProps,
  ): Promise<IAutoMovieHostCandidateRate[] | IChangeReceipt> {
    return applyCandidate(props);
  }

  /**
   * Apply one dated change without mutating earlier records.
   *
   * Open from null, present once, append requests in UTC order, then complete
   * review. Repeated or out-of-order transitions throw.
   */
  export function update(
    output: string,
    record: IAutoMovieHostCandidateRecord | null,
    change: IAutoMovieHostCandidateChange,
  ): IAutoMovieHostCandidateRecord {
    return updateCandidateRecord(output, record, change);
  }

  /**
   * Read a record's outcome. An absent candidate or open review is undecided.
   * Once the review ends, in-scope corrections take precedence over revisions.
   */
  export function outcome(
    record: IAutoMovieHostCandidateRecord,
  ): IAutoMovieHostCandidateRecord.Outcome {
    return readCandidateOutcome(record);
  }

  /**
   * Count outcomes and requests by production kind and commission, with elapsed
   * seconds and cost totals by their recorded units. The correction rate is
   * corrected candidates over completed reviews, or null when none ended.
   */
  export function rate(
    records: readonly IAutoMovieHostCandidateRecord[],
  ): IAutoMovieHostCandidateRate[] {
    return rateCandidates(records);
  }
}
