import { parseArgs } from "node:util";

import type { AutoMovieHostCandidate } from "../../candidate/AutoMovieHostCandidate";
import type { IHostMode } from "../command/IHostMode";
import { assertHostMode } from "../command/assertHostMode";
import { isTableKey } from "../command/isTableKey";
import { parseHostOptions } from "../command/parseHostOptions";
import { CANDIDATE_COMMISSION } from "./CANDIDATE_COMMISSION";
import { CANDIDATE_MODES } from "./CANDIDATE_MODES";
import { CANDIDATE_OBSERVATIONS } from "./CANDIDATE_OBSERVATIONS";
import { CANDIDATE_OPTIONS } from "./CANDIDATE_OPTIONS";
import { CANDIDATE_PRODUCTIONS } from "./CANDIDATE_PRODUCTIONS";
import { CANDIDATE_REQUESTS } from "./CANDIDATE_REQUESTS";

/**
 * Parse `automovie candidate` arguments.
 *
 * Every operation except `rate` accepts `--at` as an ISO 8601 UTC instant and
 * defaults to `now`.
 *
 * @param args The arguments after the command name.
 * @param now The current ISO 8601 UTC instant.
 * @returns The parsed command.
 * @throws For a missing or unknown operation, unknown options, missing or
 * repeated values or invalid arguments.
 */
export function readCandidateCommand(
  args: readonly string[],
  now: string,
): AutoMovieHostCandidate.IOperation {
  const [name, ...rest]: readonly string[] = args;
  if (name === "rate") {
    const records: string[] = parseArgs({
      args: [...rest],
      options: {},
      allowPositionals: true,
      strict: true,
    }).positionals;
    if (records.length === 0) refuse("Name at least one record file.");
    return { type: "rate", records };
  }
  if (name === "open") {
    const values: IValues = read(rest, CANDIDATE_MODES.open, now);
    const commission: string = required(values, "commission");
    if (!CANDIDATE_COMMISSION.test(commission))
      refuse(
        `--commission must have 1 to 64 letters, digits and hyphens: ${commission}`,
      );
    return {
      type: "change",
      output: values.output,
      change: {
        type: "open",
        commission,
        production: oneOf(values, "production", CANDIDATE_PRODUCTIONS),
        at: values.at,
      },
    };
  }
  if (name === "present") {
    const values: IValues = read(rest, CANDIDATE_MODES.present, now);
    const { report, file, cost }: Record<string, string | undefined> =
      values.single;
    const unit: string | undefined = values.single["cost-unit"];
    if ((report === undefined) === (file === undefined))
      refuse("Name the presented bytes with --report or --file.");
    if ((cost === undefined) !== (unit === undefined))
      refuse("Give --cost and --cost-unit together.");
    if (cost !== undefined && !/^\d+(?:\.\d+)?$/u.test(cost))
      refuse(`--cost must be a nonnegative decimal: ${cost}`);
    return {
      type: "present",
      output: values.output,
      source:
        report !== undefined
          ? { type: "report", report }
          : { type: "file", file: file! },
      observed: {
        mode: oneOf(values, "mode", CANDIDATE_OBSERVATIONS),
        scope: required(values, "scope"),
      },
      decision: required(values, "decision"),
      unresolved: [...values.unresolved],
      cost: cost === undefined ? null : { amount: Number(cost), unit: unit! },
      at: values.at,
    };
  }
  if (name === "request") {
    const values: IValues = read(rest, CANDIDATE_MODES.request, now);
    return {
      type: "change",
      output: values.output,
      change: {
        type: "request",
        request: {
          type: oneOf(values, "type", CANDIDATE_REQUESTS),
          note: required(values, "note"),
          at: values.at,
          mark: values.single.mark ?? null,
        },
      },
    };
  }
  if (name === "complete") {
    const values: IValues = read(rest, CANDIDATE_MODES.complete, now);
    return {
      type: "change",
      output: values.output,
      change: { type: "complete", at: values.at },
    };
  }
  return refuse(
    name === undefined
      ? "candidate needs one of open, present, request, complete or rate."
      : `Unknown command: ${name}`,
  );
}


/** The parsed option values of one record command. */
interface IValues {
  /** The admitted output name. */
  output: string;

  /** The step's instant, `now` when `--at` is absent. */
  at: string;

  /** Every `--unresolved` value in order. */
  unresolved: readonly string[];

  /** The other options, each given at most once. */
  single: Record<string, string | undefined>;
}


/**
 * Parse the options one record command reads. The output name becomes a file
 * name in the layout's folder of records, so it admits no path separator.
 */
function read(
  args: readonly string[],
  mode: IHostMode,
  now: string,
): IValues {
  const parsed: ReadonlyMap<string, readonly string[]> = parseHostOptions(
    "candidate",
    args,
    CANDIDATE_OPTIONS,
  );
  assertHostMode("candidate", mode, CANDIDATE_OPTIONS, parsed.keys());
  const single: Record<string, string | undefined> = Object.fromEntries(
    [...parsed].map(
      ([option, list]: [string, readonly string[]]): [
        string,
        string | undefined,
      ] => [option, list[0]],
    ),
  );
  const unresolved: readonly string[] = parsed.get("unresolved") ?? [];
  const output: string | undefined = single.output;
  if (output === undefined || !/^[A-Za-z0-9][A-Za-z0-9._-]*$/u.test(output))
    refuse("--output must be a file-safe output name.");
  const at: string = single.at ?? now;
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/u.test(at))
    refuse(`--at must be an ISO 8601 UTC instant: ${at}`);
  return { output, at, unresolved, single };
}

/** Read a required option. */
function required(values: IValues, option: string): string {
  const value: string | undefined = values.single[option];
  if (value === undefined || value.trim() === "")
    refuse(`--${option} is required.`);
  return value;
}

/** Read a required option that names an entry of a table. */
function oneOf<T extends string>(
  values: IValues,
  option: string,
  table: Readonly<Record<T, unknown>>,
): T {
  const value: string = required(values, option);
  if (!isTableKey(table, value))
    refuse(
      `--${option} must be one of ${Object.keys(table).join(", ")}: ${value}`,
    );
  return value;
}

/** Refuse the arguments and point to help. */
function refuse(message: string): never {
  throw new Error(`${message}\nSee automovie candidate --help.`);
}
