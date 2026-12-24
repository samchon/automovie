import type { AutoMovieHostReview } from "../../review/AutoMovieHostReview";
import type { IHostOption } from "../command/IHostOption";
import { assertHostMode } from "../command/assertHostMode";
import { isTableKey } from "../command/isTableKey";
import { readPageTimeout } from "../page/readPageTimeout";
import { REVIEW_ACTIVITIES } from "./REVIEW_ACTIVITIES";
import { REVIEW_DECISIONS } from "./REVIEW_DECISIONS";
import { REVIEW_MODES } from "./REVIEW_MODES";
import { REVIEW_OPTIONS } from "./REVIEW_OPTIONS";

/** Admit a production review operation and its host options. */
export function readReviewOptions(
  values: ReadonlyMap<string, string>,
): AutoMovieHostReview.IOptions {
  for (const [key, value] of values) {
    if (
      !REVIEW_OPTIONS.some((option: IHostOption): boolean => option.name === key)
    )
      throw new Error(
        `Review takes no option --${key}; it takes ${REVIEW_OPTIONS.map((option: IHostOption): string => `--${option.name}`).join(", ")}`,
      );
    if (value.trim() === "")
      throw new Error(`Review option --${key} needs a value`);
  }
  const film: boolean = values.has("file") || values.has("mark");
  assertHostMode(
    "Review",
    film ? REVIEW_MODES.film : REVIEW_MODES.inspector,
    REVIEW_OPTIONS,
    values.keys(),
  );
  return film ? fileOptions(values) : inspectorOptions(values);
}

/**
 * Record only a loopback HTTP inspector for a finite wall-clock duration.
 */
function inspectorOptions(
  values: ReadonlyMap<string, string>,
): AutoMovieHostReview.IInspectorOperation {
  const url: string | undefined = values.get("url");
  const text: string | undefined = values.get("seconds");
  if (url === undefined || text === undefined)
    throw new Error(
      "Review needs --url <inspector address> and --seconds <s>, or --file / --mark",
    );
  let address: URL;
  try {
    address = new URL(url);
  } catch (error) {
    throw new Error(`Review --url "${url}" is not an address`, {
      cause: error,
    });
  }
  if (
    address.protocol !== "http:" ||
    !["127.0.0.1", "localhost", "[::1]"].includes(address.hostname)
  )
    throw new Error(
      `Review --url "${url}" is not an HTTP page on this machine`,
    );
  const seconds: number | null = decimal(text);
  if (seconds === null || seconds <= 0 || seconds === Infinity)
    throw new Error(
      `Review --seconds "${text}" is not a number of seconds above 0`,
    );
  const timeout: string | undefined = values.get("timeout-ms");
  return {
    type: "inspector",
    url: address.href,
    seconds,
    out: values.get("out") ?? null,
    ...(timeout === undefined
      ? {}
      : { timeout: readPageTimeout(timeout, "Review") }),
  };
}

/**
 * Admits a new mark, an explicit rebind, or replay of an existing mark.
 */
function fileOptions(
  values: ReadonlyMap<string, string>,
): AutoMovieHostReview.IFileOperation {
  const file: string | null = values.get("file") ?? null;
  const mark: string | null = values.get("mark") ?? null;
  const note: string | null = values.get("note") ?? null;
  const at: number | null = second(values, "at");
  const from: number | null = second(values, "from");
  const to: number | null = second(values, "to");
  if (at !== null && (from !== null || to !== null))
    throw new Error("Review --at excludes --from and --to");
  if ((from === null) !== (to === null) || (from !== null && to! <= from))
    throw new Error("Review needs both --from and --to with --from below --to");
  const requested: AutoMovieHostReview.IFileOptions["requested"] =
    at !== null ? { from: at, to: null } : from !== null ? { from, to } : null;
  if (requested !== null && file === null)
    throw new Error("Review --at, --from and --to need --file");
  if (mark === null && (requested === null || note === null))
    throw new Error(
      "A new review mark needs --at or --from and --to, and --note",
    );

  const reviewer: string | null = values.get("reviewer") ?? null;
  const decision: string | null = values.get("decision") ?? null;
  const viewed: string | null = values.get("viewed") ?? null;
  if (decision !== null && !isTableKey(REVIEW_DECISIONS, decision))
    throw new Error(
      `Review --decision takes one of ${Object.keys(REVIEW_DECISIONS).join(", ")}`,
    );
  if (viewed !== null && !isTableKey(REVIEW_ACTIVITIES, viewed))
    throw new Error(
      `Review --viewed takes one of ${Object.keys(REVIEW_ACTIVITIES).join(", ")}`,
    );
  if (
    (reviewer === null) !== (decision === null) ||
    (decision === null) !== (viewed === null)
  )
    throw new Error("Give --reviewer, --decision and --viewed together");
  if (requested === null && (note !== null || reviewer !== null))
    throw new Error(
      "Add a note or decision at an explicit position with --file",
    );
  if (viewed !== null) {
    const { span } = REVIEW_ACTIVITIES[viewed];
    if (span === "frame" && at === null)
      throw new Error(
        `Review --viewed ${viewed} needs --at to select one frame`,
      );
    if (span === "interval" && (requested === null || requested.to === null))
      throw new Error(`Review --viewed ${viewed} needs --from and --to`);
  }
  const out: string | null = values.get("out") ?? null;

  // A pick draws one instant of a subject module.
  const pick: string | undefined = values.get("pick");
  const view: string | undefined = values.get("view");
  const module: string | undefined = values.get("module");
  const props: string | undefined = values.get("props");
  if (pick !== undefined && requested !== null && requested.to !== null)
    throw new Error(
      "Review --pick needs one instant; select it with --at instead of --from and --to",
    );
  if (pick !== undefined && requested === null)
    throw new Error("Review --pick needs --file and --at");
  if (props !== undefined && module === undefined)
    throw new Error("Review --props needs --module");
  if (pick !== undefined && mark === null && module === undefined)
    throw new Error(
      "Review --pick draws the subject; name its module with --module",
    );
  if (pick === undefined && (mark === null || requested === null)) {
    if (module !== undefined)
      throw new Error(
        "Review --module draws a pick; add --pick, or rebind a picked mark",
      );
    if (view !== undefined)
      throw new Error(
        "Review --view places a pick; add --pick, or rebind a picked mark",
      );
  }
  const picked: Pick<
    AutoMovieHostReview.IFileOptions,
    "pick" | "view" | "module" | "props"
  > = {
    ...(pick === undefined ? {} : { pick }),
    ...(view === undefined ? {} : { view }),
    ...(module === undefined ? {} : { module }),
    ...(props === undefined ? {} : { props }),
  };
  if (requested === null && mark !== null)
    return {
      type: "replay",
      file,
      mark,
      requested,
      note: null,
      reviewer: null,
      decision: null,
      viewed: null,
      out,
    };
  if (requested !== null && file !== null) {
    if (mark !== null)
      return {
        type: "rebind",
        file,
        mark,
        requested,
        note,
        reviewer,
        decision,
        viewed,
        out,
        ...picked,
      };
    if (note !== null)
      return {
        type: "create",
        file,
        mark,
        requested,
        note,
        reviewer,
        decision,
        viewed,
        out,
        ...picked,
      };
  }
  throw new Error(
    "A new review mark needs --at or --from and --to, and --note",
  );
}

/**
 * Reads a nonnegative film second, or null when absent. Text that does not
 * spell an unsigned decimal is refused with the range.
 */
function second(
  values: ReadonlyMap<string, string>,
  key: string,
): number | null {
  const text: string | undefined = values.get(key);
  if (text === undefined) return null;
  const value: number | null = decimal(text);
  if (value === null)
    throw new Error(`Review --${key} needs a nonnegative second`);
  return value;
}

/**
 * The unsigned decimal number a text spells, or null when its grammar spells
 * none.
 */
function decimal(text: string): number | null {
  return /^\s*(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?\s*$/u.test(text)
    ? Number(text)
    : null;
}
