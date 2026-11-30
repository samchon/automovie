import type { IAutoMovieCliCandidateChange } from "../IAutoMovieCliCandidateChange";
import type { IAutoMovieCliCandidateRecord } from "../IAutoMovieCliCandidateRecord";

/** A parsed `pnpm run candidate` command. */
export type ICandidateCommand =
  | ICandidateCommand.IChange
  | ICandidateCommand.IPresent
  | ICandidateCommand.IRate;

/** The commands of `pnpm run candidate`. */
export namespace ICandidateCommand {
  /** Open, add a request to or complete one output's record. */
  export interface IChange {
    /** Discriminant. */
    type: "change";

    /** The commissioned output's name. */
    output: string;

    /** The step to apply. */
    change: Exclude<
      IAutoMovieCliCandidateChange,
      IAutoMovieCliCandidateChange.IPresent
    >;
  }

  /** Present the first candidate of one output from its file. */
  export interface IPresent {
    /** Discriminant. */
    type: "present";

    /** The commissioned output's name. */
    output: string;

    /** Where the presented bytes come from. */
    source: Source;

    /** The director's own observation of the candidate. */
    observed: IAutoMovieCliCandidateRecord.IObservation;

    /** The director's recorded decision. */
    decision: string;

    /** Evidence still unresolved at presentation. */
    unresolved: string[];

    /** Recorded cost of producing the candidate; null when unrecorded. */
    cost: IAutoMovieCliCandidateRecord.ICost | null;

    /** ISO 8601 UTC instant of presentation. */
    at: string;
  }

  /** Compute correction rates over record files. */
  export interface IRate {
    /** Discriminant. */
    type: "rate";

    /** Paths of the sample's record files. */
    records: string[];
  }

  /** The presented bytes of a render or of any other file. */
  export type Source = IReportSource | IFileSource;

  /** A published render, read from its `render-report.json`. */
  export interface IReportSource {
    /** Discriminant. */
    type: "report";

    /** Project-relative path of the render report. */
    report: string;
  }

  /** Any other presented file, such as a screenplay or an asset. */
  export interface IFileSource {
    /** Discriminant. */
    type: "file";

    /** Project-relative path of the file. */
    file: string;
  }
}
