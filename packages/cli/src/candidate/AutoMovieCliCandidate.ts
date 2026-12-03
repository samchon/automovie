import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { readErrorCode } from "../file/internal/readErrorCode";
import type { IAutoMovieCliCandidateChange } from "./IAutoMovieCliCandidateChange";
import type { IAutoMovieCliCandidateRate } from "./IAutoMovieCliCandidateRate";
import type { IAutoMovieCliCandidateRecord } from "./IAutoMovieCliCandidateRecord";
import type { ICandidateCommand } from "./internal/ICandidateCommand";
import { readCandidateCommand } from "./internal/readCandidateCommand";
import { readCandidateFile } from "./internal/readCandidateFile";

const PRODUCTIONS: readonly IAutoMovieCliCandidateRecord.Production[] = [
  "independent",
  "assisted",
];

const COMMISSIONS: readonly IAutoMovieCliCandidateRecord.Commission[] = [
  "screenplay",
  "motion-hint",
  "direct-film",
  "generated-film",
  "asset",
];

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
    const root: string = path.resolve(props.root);
    const command: ICandidateCommand = readCandidateCommand(
      props.args,
      props.now ?? new Date().toISOString(),
    );
    if (command.type === "rate") {
      const records: IAutoMovieCliCandidateRecord[] = await Promise.all(
        command.records.map(
          async (file: string): Promise<IAutoMovieCliCandidateRecord> =>
            JSON.parse(
              await readFile(path.resolve(root, file), "utf8"),
            ) as IAutoMovieCliCandidateRecord,
        ),
      );
      return JSON.stringify(AutoMovieCliCandidate.rate(records), null, 2);
    }
    const file: string = path.join(
      root,
      "docs",
      "acceptance",
      `${command.output}.candidate.json`,
    );
    const change: IAutoMovieCliCandidateChange =
      command.type === "change"
        ? command.change
        : {
            type: "present",
            candidate: {
              ...(await readCandidateFile(root, command.output, command.source)),
              presentedAt: command.at,
              observed: command.observed,
              decision: command.decision,
              unresolved: command.unresolved,
              cost: command.cost,
            },
          };
    const record: IAutoMovieCliCandidateRecord = AutoMovieCliCandidate.update(
      command.output,
      await readRecord(file),
      change,
    );
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, `${JSON.stringify(record, null, 2)}\n`);
    return JSON.stringify({
      record: path.relative(root, file).split(path.sep).join("/"),
      outcome: AutoMovieCliCandidate.outcome(record),
    });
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
    if (change.type === "open") {
      if (record !== null)
        throw new Error(`The candidate record of ${output} is already open.`);
      return {
        output,
        commission: change.commission,
        production: change.production,
        openedAt: change.at,
        candidate: null,
        requests: [],
        reviewedAt: null,
      };
    }
    if (record === null)
      throw new Error(`Open the candidate record of ${output} at intake first.`);
    if (change.type === "present") {
      // Only the first presentation counts. A retake or replacement stays in
      // the acceptance record and its review marks.
      if (record.candidate !== null)
        throw new Error(
          `The first candidate of ${output} is already recorded; a later candidate does not replace it.`,
        );
      follow(change.candidate.presentedAt, record.openedAt, "intake");
      return { ...record, candidate: change.candidate };
    }
    const candidate: IAutoMovieCliCandidateRecord.ICandidate | null =
      record.candidate;
    if (candidate === null)
      throw new Error(`Present the first candidate of ${output} first.`);
    if (record.reviewedAt !== null)
      throw new Error(
        `The review of the first candidate of ${output} has already ended.`,
      );
    const last: string = record.requests.at(-1)?.at ?? candidate.presentedAt;
    if (change.type === "request") {
      follow(change.request.at, last, "the previous step");
      return { ...record, requests: [...record.requests, change.request] };
    }
    follow(change.at, last, "the previous step");
    return { ...record, reviewedAt: change.at };
  }

  /**
   * Read a record's outcome. An absent candidate or open review is undecided.
   * Once the review ends, in-scope corrections take precedence over revisions.
   */
  export function outcome(
    record: IAutoMovieCliCandidateRecord,
  ): IAutoMovieCliCandidateRecord.Outcome {
    if (record.candidate === null) return "no-candidate";
    if (record.reviewedAt === null) return "pending";
    if (
      record.requests.some(
        (request: IAutoMovieCliCandidateRecord.IRequest): boolean =>
          request.type === "correction",
      )
    )
      return "corrected";
    return record.requests.length === 0 ? "accepted" : "revised";
  }

  /**
   * Count outcomes and requests by production kind and commission, with elapsed
   * seconds and cost totals by their recorded units. The correction rate is
   * corrected candidates over completed reviews, or null when none ended.
   */
  export function rate(
    records: readonly IAutoMovieCliCandidateRecord[],
  ): IAutoMovieCliCandidateRate[] {
    const rates: IAutoMovieCliCandidateRate[] = [];
    for (const production of PRODUCTIONS)
      for (const commission of COMMISSIONS) {
        const group: IAutoMovieCliCandidateRecord[] = records.filter(
          (record: IAutoMovieCliCandidateRecord): boolean =>
            record.production === production && record.commission === commission,
        );
        if (group.length !== 0) rates.push(rateCandidateCorrectionsRate(production, commission, group));
      }
    return rates;
  }
}

/* A missing file is the state before intake. */
async function readRecord(
  file: string,
): Promise<IAutoMovieCliCandidateRecord | null> {
  try {
    return JSON.parse(
      await readFile(file, "utf8"),
    ) as IAutoMovieCliCandidateRecord;
  } catch (error) {
    if (readErrorCode(error) === "ENOENT") return null;
    throw error;
  }
}

/* Refuse a step recorded before the step it follows. */
function follow(at: string, previous: string, name: string): void {
  if (Date.parse(at) < Date.parse(previous))
    throw new Error(`The step at ${at} precedes ${name} at ${previous}.`);
}

/* Count one group's outcomes, requests, elapsed time and cost. */
function rateCandidateCorrectionsRate(
  production: IAutoMovieCliCandidateRecord.Production,
  commission: IAutoMovieCliCandidateRecord.Commission,
  group: readonly IAutoMovieCliCandidateRecord[],
): IAutoMovieCliCandidateRate {
  const outcomes: Record<IAutoMovieCliCandidateRecord.Outcome, number> = {
    "no-candidate": 0,
    pending: 0,
    corrected: 0,
    revised: 0,
    accepted: 0,
  };
  const requests: Record<IAutoMovieCliCandidateRecord.RequestType, number> = {
    correction: 0,
    revision: 0,
  };
  const cost: Record<string, number> = {};
  let elapsedSeconds: number = 0;
  let unpricedCandidates: number = 0;
  for (const record of group) {
    outcomes[AutoMovieCliCandidate.outcome(record)] += 1;
    for (const request of record.requests) requests[request.type] += 1;
    const candidate: IAutoMovieCliCandidateRecord.ICandidate | null =
      record.candidate;
    if (candidate === null) continue;
    elapsedSeconds +=
      (Date.parse(candidate.presentedAt) - Date.parse(record.openedAt)) / 1000;
    if (candidate.cost === null) unpricedCandidates += 1;
    else
      cost[candidate.cost.unit] =
        (cost[candidate.cost.unit] ?? 0) + candidate.cost.amount;
  }
  const decided: number =
    outcomes.corrected + outcomes.revised + outcomes.accepted;
  return {
    production,
    commission,
    records: group.length,
    outcomes,
    requests,
    correctionRate: decided === 0 ? null : outcomes.corrected / decided,
    elapsedSeconds,
    cost,
    unpricedCandidates,
  };
}
