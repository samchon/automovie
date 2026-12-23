import { parseArgs } from "node:util";

import type { AutoMovieHostCandidate } from "../../candidate/AutoMovieHostCandidate";
import type { IHostOption } from "../command/IHostOption";
import { parseHostOptions } from "../command/parseHostOptions";
import { CANDIDATE_OPTIONS } from "./CANDIDATE_OPTIONS";
import { CANDIDATE_VALUES } from "./CANDIDATE_VALUES";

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
    const values: IValues = read(rest, ["commission", "production"], now);
    return {
      type: "change",
      output: values.output,
      change: {
        type: "open",
        commission: oneOf(values, "commission", CANDIDATE_VALUES.commission),
        production: oneOf(values, "production", CANDIDATE_VALUES.production),
        at: values.at,
      },
    };
  }
  if (name === "present") {
    const values: IValues = read(
      rest,
      [
        "report",
        "file",
        "mode",
        "scope",
        "decision",
        "unresolved",
        "cost",
        "cost-unit",
      ],
      now,
    );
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
        mode: oneOf(values, "mode", CANDIDATE_VALUES.mode),
        scope: required(values, "scope"),
      },
      decision: required(values, "decision"),
      unresolved: [...values.unresolved],
      cost: cost === undefined ? null : { amount: Number(cost), unit: unit! },
      at: values.at,
    };
  }
  if (name === "request") {
    const values: IValues = read(rest, ["type", "note", "mark"], now);
    return {
      type: "change",
      output: values.output,
      change: {
        type: "request",
        request: {
          type: oneOf(values, "type", CANDIDATE_VALUES.type),
          note: required(values, "note"),
          at: values.at,
          mark: values.single.mark ?? null,
        },
      },
    };
  }
  if (name === "complete") {
    const values: IValues = read(rest, [], now);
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
 * Parse one record command's options. `--output` and `--at` belong to every
 * record command. The output name becomes
 * a file name under `docs/acceptance/`, so it admits no path separator.
 */
function read(
  args: readonly string[],
  names: readonly string[],
  now: string,
): IValues {
  const admitted: ReadonlySet<string> = new Set(["output", "at", ...names]);
  const parsed: ReadonlyMap<string, readonly string[]> = parseHostOptions(
    "candidate",
    args,
    CANDIDATE_OPTIONS.filter((option: IHostOption): boolean =>
      admitted.has(option.name),
    ),
  );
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

/** Read a required option from its closed set of values. */
function oneOf<T extends string>(
  values: IValues,
  option: string,
  allowed: readonly T[],
): T {
  const value: string = required(values, option);
  if (!(allowed as readonly string[]).includes(value))
    refuse(`--${option} must be one of ${allowed.join(", ")}: ${value}`);
  return value as T;
}

/** Refuse the arguments and point to help. */
function refuse(message: string): never {
  throw new Error(`${message}\nSee automovie candidate --help.`);
}
