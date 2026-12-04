import type { IAutoMovieCliCandidateChange } from "./IAutoMovieCliCandidateChange";
import type { IAutoMovieCliCandidateRate } from "./IAutoMovieCliCandidateRate";
import type { IAutoMovieCliCandidateRecord } from "./IAutoMovieCliCandidateRecord";
import { rateCandidates } from "../internal/candidate/rateCandidates";
import { readCandidateOutcome } from "../internal/candidate/readCandidateOutcome";
import { updateCandidateRecord } from "../internal/candidate/updateCandidateRecord";
import { runCandidateCommand } from "../internal/candidate/runCandidateCommand";

/** Record and rate the first candidate of commissioned production outputs. */
export namespace AutoMovieCliCandidate {
  /** The production directory, command tokens and optional default clock. */
  export interface IRunProps {
    /** Directory resolving record and artifact paths. */
    readonly root: string;
    /** Arguments after the `candidate` subcommand. */
    readonly args: readonly string[];
    /** Current ISO 8601 UTC instant, defaulting to the time of the call. */
    readonly now?: string;
  }

  /**
   * Run an intake, presentation, request, completion or rate command.
   *
   * A record change writes `docs/acceptance/<output>.candidate.json` in the
   * production and returns the relative path and derived outcome as JSON. A
   * rate command reads the named record files and returns the grouped rates as
   * JSON. An invalid command, transition or artifact rejects the request.
   *
   * @param props The production directory, command tokens and default time.
   * @returns The JSON text for the caller to display.
   */
  export async function run(
    props: AutoMovieCliCandidate.IRunProps,
  ): Promise<string> {
    return runCandidateCommand(props);
  }

  /**
   * Apply a dated change to one output's first-candidate record.
   *
   * Open with a null record, present once, append requests in UTC order and
   * complete the review. A repeated or out-of-order transition throws.
   * Previously returned records retain their data.
   */
  export function update(
    output: string,
    record: IAutoMovieCliCandidateRecord | null,
    change: IAutoMovieCliCandidateChange,
  ): IAutoMovieCliCandidateRecord {
    return updateCandidateRecord(output, record, change);
  }

  /**
   * Read a record's outcome. An absent candidate or open review is undecided.
   * Once the review ends, in-scope corrections take precedence over revisions.
   */
  export function outcome(
    record: IAutoMovieCliCandidateRecord,
  ): IAutoMovieCliCandidateRecord.Outcome {
    return readCandidateOutcome(record);
  }

  /**
   * Count outcomes and requests by production kind and commission, with elapsed
   * seconds and cost totals by their recorded units. The correction rate is
   * corrected candidates over completed reviews, or null when none ended.
   */
  export function rate(
    records: readonly IAutoMovieCliCandidateRecord[],
  ): IAutoMovieCliCandidateRate[] {
    return rateCandidates(records);
  }
}
