import type {
  IAutoMovieDeliveryContentAudit,
  IAutoMovieInspectionPick,
  IAutoMovieInspectionPickPoint,
} from "@automovie/interface";
import type * as Render from "@automovie/render";
import { randomUUID } from "node:crypto";
import * as fs from "node:fs/promises";
import * as path from "node:path";
import type * as Playwright from "playwright-core";

import { AutoMovieCliCapture } from "../capture/AutoMovieCliCapture";
import type { AutoMovieFfmpegStaticPath } from "../internal/ffmpeg/AutoMovieFfmpegStaticPath";
import { resolveFfmpeg } from "../internal/ffmpeg/resolveFfmpeg";
import { runFfmpeg } from "../internal/ffmpeg/runFfmpeg";
import { AutoMovieCliFile } from "../file/AutoMovieCliFile";
import { readErrorCode } from "../internal/file/readErrorCode";
import { AutoMovieCliProduction } from "../production/AutoMovieCliProduction";
import type { AutoMovieCliReviewTypes } from "./AutoMovieCliReviewTypes";
import type { IAutoMovieCliReviewObservation } from "./IAutoMovieCliReviewObservation";
import { captureReviewPick } from "../internal/review/captureReviewPick";
import { readReviewFileOperation } from "../internal/review/readReviewFileOperation";
import { sameReviewFile } from "../internal/review/sameReviewFile";

/*
 * Milliseconds the page may take to load and show its controls: ten minutes,
 * room for a film that prepares its performance before its first frame.
 */
const PREPARE: number = 600_000;

/*
 * Longest pause between two readings of the time readout, milliseconds.
 */
const READING: number = 500;

/*
 * The time readout the inspector shows: the second and the duration, such as
 * `1.25 / 12.00 s`.
 */
const READOUT: RegExp = /\d+\.\d+ \/ \d+\.\d+ s/u;

/*
 * The longest Inspector recording in wall-clock seconds, one day.
 */
const LONGEST: number = 86_400;

/** Public operations for Inspector playback and file-bound review receipts. */
export namespace AutoMovieCliReview {
  /**
   * Command options admitted by `readOptions`, written `--<name>`; the
   * command takes no other.
   */
  export const OPTIONS: readonly string[] = [
    "url",
    "seconds",
    "out",
    "file",
    "mark",
    "at",
    "from",
    "to",
    "note",
    "reviewer",
    "decision",
    "viewed",
    "pick",
    "module",
    "props",
  ];

  /** Admit exactly one Inspector recording or file-bound review request. */
  export function readOptions(
    values: ReadonlyMap<string, string>,
  ): AutoMovieCliReviewTypes.Options {
    for (const [key, value] of values) {
      if (!AutoMovieCliReview.OPTIONS.includes(key))
        throw new Error(
          `Review takes no option --${key}; it takes ${AutoMovieCliReview.OPTIONS.map((option: string): string => `--${option}`).join(", ")}`,
        );
      if (value.trim() === "")
        throw new Error(`Review option --${key} needs a value`);
    }
    return values.has("file") || values.has("mark")
      ? fileOptions(values)
      : inspectorOptions(values);
  }

  /** Run the `automovie review` command. */
  export async function review(
    props: AutoMovieCliReviewTypes.ReviewProps,
  ): Promise<number> {
    /*
     * Run `automovie review` in a production, recording Inspector playback or
     * marking and reopening a file-bound observation.
     *
     * Options are read by `readCaptureArguments` and admitted by
     * `AutoMovieCliReview.readOptions`. The recording is
     * `AutoMovieCliReview.recordPlayback` with
     * the production's `playwright-core`; it and `playback.json`, holding the time
     * readings and the page's script errors, go into `--out` or
     * `media/automovie/review`. It prints the video and the number of errors and
     * resolves to 1 when the page reported a script error. File mode delegates to
     * the published-file review host and resolves to 0 after the mark or replay
     * succeeds.
     */
    const { root } = props;
    const render: typeof Render = AutoMovieCliProduction.loadModule<typeof Render>(
      root,
      "@automovie/render",
    );
    const options: ReturnType<typeof AutoMovieCliReview.readOptions> = AutoMovieCliReview.readOptions(
      render.AutoMovieRenderCapture.readArguments(props.args),
    );
    switch (options.type) {
      case "create":
      case "rebind":
      case "replay":
        await AutoMovieCliReview.reviewFile({ options, root, env: props.env });
        return 0;
      case "inspector":
        return reviewInspector(options, root, props.env);
    }
  }

  /**
   * Create, explicitly rebind or replay a review mark for a published file.
   *
   * A mark or rebind with points to pick, the operation's `pick` or the earlier
   * mark's, draws one capture cell of the published subject from its module
   * through `capture`, by default the production's own `automovie capture`. The
   * cell is the `film` view at the first observed frame's presentation time, or
   * at the requested second without a native grid. The receipt then holds its
   * picks with the record's path and SHA-256, scoped as `current-source`: they
   * describe the production as it builds now, not proven to be the source that
   * drew the delivered bytes. A pick over an interval, without a module, or
   * with a point the request parser refuses is rejected before any receipt is
   * written.
   *
   * @param props The operation, the production root, the environment and an
   *   optional pick capture.
   * @returns The receipt written, or the replayed one.
   */
  export async function reviewFile(
    props: AutoMovieCliReviewTypes.ReviewFileProps,
  ): Promise<IAutoMovieCliReviewObservation> {
    const { root } = props;
    const options: AutoMovieCliReviewTypes.FileOperation =
      readReviewFileOperation(props.options);
    const out: string = path.resolve(
      root,
      options.out ?? path.join("media", "automovie", "review", randomUUID()),
    );

    if (options.type === "replay") {
      const previous: IAutoMovieCliReviewObservation = AutoMovieCliReview.readObservation(
        await json(path.resolve(root, options.mark)),
      );
      const file: string = path.resolve(root, options.file ?? previous.file);
      const sha256: string = await hashReviewFile(file, previous);
      if (sha256 !== previous.sha256) {
        const replacement = await readPublishedReview(file, sha256).catch(
          (): null => null,
        );
        throw new Error(
          `Stale review file at ${file}. Expected SHA-256 ${previous.sha256}. ` +
            `${originalAddress(previous, replacement)}\n` +
            "Supply the original with --file, or explicitly rebind using --file and --at or --from/--to.",
        );
      }
      await replay({ ...props, out, file, mark: previous });
      return previous;
    }

    let previous: IAutoMovieCliReviewObservation | null;
    let note: string;
    if (options.type === "rebind") {
      previous = AutoMovieCliReview.readObservation(
        await json(path.resolve(root, options.mark)),
      );
      note = options.note ?? previous.note;
    } else {
      previous = null;
      note = options.note;
    }
    // The points to pick: the reviewer's, or a rebound mark's again.
    const pick: IReviewPick | null = readPick(options, previous);
    const file: string = path.resolve(root, options.file);
    const sha256: string = await hashReviewFile(file, previous);
    const report = await readPublishedReview(file, sha256);
    if (previous !== null && previous.subject !== report.subject)
      throw new Error(
        `Review rebind needs the same subject, ${previous.subject}, but this delivery reports ${report.subject}`,
      );

    const clock: IAutoMovieReviewClock | null = await readClock(
      report.delivery,
      sha256,
    );
    const observed: IAutoMovieCliReviewObservation["observed"] =
      clock === null ? null : windowAt(clock, options.requested);
    const mark: IAutoMovieCliReviewObservation = {
      version: 1,
      subject: report.subject,
      file: relative(root, file),
      sha256,
      note,
      reviewer: options.reviewer,
      decision: options.decision,
      viewed: options.viewed,
      requested: options.requested,
      observed,
      unavailable:
        observed === null
          ? "The published report does not establish a continuous native video grid"
          : null,
      cut: resolveCut(report.cut, clock, observed),
      previous:
        options.type === "rebind"
          ? relative(root, path.resolve(root, options.mark))
          : null,
    };
    if (pick !== null)
      mark.picks = await drawPicks({
        pick,
        root,
        subject: report.subject,
        // The first decoded frame the mark observes, or the asked second.
        seconds:
          observed === null
            ? options.requested.from
            : timestampSeconds(observed.start),
        out: path.join(out, "pick"),
        capture: props.capture ?? captureReviewPick(root, props.env),
      });
    AutoMovieCliReview.readObservation(mark);
    await fs.mkdir(out, { recursive: true });
    const receipt: string = path.join(out, "review.json");
    const handle: fs.FileHandle = await fs.open(receipt, "wx");
    try {
      await handle.writeFile(JSON.stringify(mark, null, 2) + "\n", "utf8");
    } catch (cause) {
      await handle.close();
      await fs.unlink(receipt);
      throw cause;
    }
    await handle.close();
    process.stdout.write(
      `review mark: ${receipt}\n${reviewFileImplementationAddress(mark)}\n` +
        (mark.cut.success
          ? `cut: entry ${mark.cut.entry} (${mark.cut.shot})\n`
          : `cut: ${mark.cut.reason}\n`) +
        (previous === null ? "" : `${originalAddress(previous, report)}\n`) +
        (mark.picks === undefined ? "" : describePicks(root, mark.picks)),
    );
    return mark;
  }

  /** Record real-time playback of an Inspector page. */
  export async function recordPlayback(
    props: AutoMovieCliReviewTypes.PlaybackProps,
  ): Promise<AutoMovieCliReviewTypes.PlaybackRecord> {
    const chromium: IRecordingChromium = props.chromium as IRecordingChromium;
    const plan: ReturnType<typeof AutoMovieCliCapture.planChromiumLaunch> =
      AutoMovieCliCapture.planChromiumLaunch("gpu", props.env);
    await fs.mkdir(props.out, { recursive: true });
    const browser: IRecordingBrowser = await chromium.launch({
      headless: true,
      args: [
        ...plan.args,
        "--autoplay-policy=no-user-gesture-required",
        "--disable-background-timer-throttling",
      ],
      ...(plan.executablePath === undefined
        ? {}
        : { executablePath: plan.executablePath }),
    });
    try {
      const viewport: IRecordPlaybackImplementationViewport = {
        width: 1280,
        height: 900,
      };
      const context: IRecordingContext = await browser.newContext({
        viewport,
        recordVideo: { dir: props.out, size: viewport },
      });
      const page: IRecordingPage = await context.newPage();
      const errors: string[] = [];
      const failed: Promise<never> = new Promise((_resolve, reject): void => {
        page.on("pageerror", (error: Error): void => {
          errors.push(error.message);
          console.error("Inspector page error:", error.stack ?? error.message);
          reject(
            new Error(
              `The inspector page at ${props.url} failed during initialization`,
              { cause: error },
            ),
          );
        });
      });
      const play: IRecordingLocator = page
        .getByRole("button", { name: "Play", exact: true })
        .first();
      const readout: IRecordingLocator = page
        .locator("output", { hasText: READOUT })
        .first();
      await Promise.race([
        (async (): Promise<void> => {
          await page.goto(props.url, {
            waitUntil: "domcontentloaded",
            timeout: PREPARE,
          });
          await play.waitFor({ timeout: PREPARE });
          await readout.waitFor({ timeout: PREPARE });
        })(),
        failed,
      ]);

      // Press Play and read the readout for the observed seconds.
      await play.click();
      const started: number = performance.now();
      const readings: IRecordPlaybackImplementationReading[] = [];
      while (performance.now() - started < props.seconds * 1000) {
        readings.push({
          elapsedSeconds: (performance.now() - started) / 1000,
          text: await readout.innerText(),
        });
        await page.waitForTimeout(
          Math.min(
            READING,
            Math.max(1, props.seconds * 1000 - (performance.now() - started)),
          ),
        );
      }
      const video: IRecordPlaybackImplementationVideo | null = page.video();
      await context.close();
      if (video === null)
        throw new Error("The browser produced no playback recording");
      return { video: await video.path(), readings, errors };
    } finally {
      await browser.close();
    }
  }

  /** Admit one stored review receipt and its selected scope. */
  export function readObservation(
    value: unknown,
  ): IAutoMovieCliReviewObservation {
    if (!record(value) || !admitted(value))
      throw new Error("Invalid file review receipt");
    if (
      value.viewed === "still" &&
      (value.observed === null
        ? value.requested.to !== null
        : value.observed.endFrame - value.observed.firstFrame !== 1)
    )
      throw new Error("Invalid file review receipt: a still selects one frame");
    return value;
  }
}

/*
 * Record only a loopback HTTP Inspector for a finite wall-clock duration.
 */
function inspectorOptions(
  values: ReadonlyMap<string, string>,
): AutoMovieCliReviewTypes.IInspectorOperation {
  const url: string | undefined = values.get("url");
  const text: string | undefined = values.get("seconds");
  if (url === undefined || text === undefined)
    throw new Error(
      "Review needs --url <inspector address> and --seconds <s>, or --file / --mark",
    );
  for (const key of values.keys())
    if (key !== "url" && key !== "seconds" && key !== "out")
      throw new Error(`Review option --${key} needs --file or --mark`);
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
  if (seconds === null || seconds <= 0 || seconds > LONGEST)
    throw new Error(
      `Review --seconds "${text}" is not a number of seconds above 0 and at most ${LONGEST}`,
    );
  return {
    type: "inspector",
    url: address.href,
    seconds,
    out: values.get("out") ?? null,
  };
}

/*
 * Admits a new mark, an explicit rebind, or replay of an existing mark.
 */
function fileOptions(
  values: ReadonlyMap<string, string>,
): AutoMovieCliReviewTypes.FileOperation {
  if (values.has("url") || values.has("seconds"))
    throw new Error(
      "Review --url and --seconds apply only to Inspector recording",
    );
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
  const requested: AutoMovieCliReviewTypes.FileOptions["requested"] =
    at !== null ? { from: at, to: null } : from !== null ? { from, to } : null;
  if (requested !== null && file === null)
    throw new Error("Review a new position with --file");
  if (mark === null && (requested === null || note === null))
    throw new Error(
      "A new review mark needs --at or --from and --to, and --note",
    );

  const reviewer: string | null = values.get("reviewer") ?? null;
  const decision: string | null = values.get("decision") ?? null;
  const viewed: string | null = values.get("viewed") ?? null;
  if (
    decision !== null &&
    decision !== "accepted" &&
    decision !== "needs-repair"
  )
    throw new Error("Review --decision takes accepted or needs-repair");
  if (
    viewed !== null &&
    viewed !== "still" &&
    viewed !== "playback" &&
    viewed !== "listening"
  )
    throw new Error("Review --viewed takes still, playback or listening");
  if (
    (reviewer === null) !== (decision === null) ||
    (decision === null) !== (viewed === null)
  )
    throw new Error("Give --reviewer, --decision and --viewed together");
  if (requested === null && (note !== null || reviewer !== null))
    throw new Error(
      "Add a note or decision at an explicit position with --file",
    );
  if (viewed === "still" && at === null)
    throw new Error("Still review needs --at to select one frame");
  if (
    (requested === null || requested.to === null) &&
    (viewed === "playback" || viewed === "listening")
  )
    throw new Error("Playback and listening review need --from and --to");
  const out: string | null = values.get("out") ?? null;

  // A pick draws one instant of a subject module.
  const pick: string | undefined = values.get("pick");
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
  if (
    module !== undefined &&
    pick === undefined &&
    (mark === null || requested === null)
  )
    throw new Error(
      "Review --module draws a pick; add --pick, or rebind a picked mark",
    );
  const picked: Pick<
    AutoMovieCliReviewTypes.FileOptions,
    "pick" | "module" | "props"
  > = {
    ...(pick === undefined ? {} : { pick }),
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

/*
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

/*
 * The unsigned decimal number a text spells, or null when its grammar spells
 * none.
 */
function decimal(text: string): number | null {
  return /^\s*(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?\s*$/u.test(text)
    ? Number(text)
    : null;
}

async function reviewInspector(
  options: AutoMovieCliReviewTypes.IInspectorOperation,
  root: string,
  env: AutoMovieCliReviewTypes.ReviewProps["env"],
): Promise<number> {
  const out: string = path.resolve(
    root,
    options.out ?? path.join("media", "automovie", "review"),
  );
  const recorded: Awaited<ReturnType<typeof AutoMovieCliReview.recordPlayback>> =
    await AutoMovieCliReview.recordPlayback({
      chromium: AutoMovieCliProduction.loadModule<typeof Playwright>(root, "playwright-core")
        .chromium,
      url: options.url,
      seconds: options.seconds,
      out,
      env,
    });
  await fs.writeFile(
    path.join(out, "playback.json"),
    JSON.stringify(recorded, null, 2),
  );
  process.stdout.write(
    `review: ${recorded.video}\n${recorded.errors.length} page errors\n`,
  );
  return recorded.errors.length === 0 ? 0 : 1;
}

/*
 * The points to pick and the module to draw them from: the operation's own, or
 * a rebound mark's again. A pick needs one instant and a module.
 */
function readPick(
  options:
    | AutoMovieCliReviewTypes.ICreateMark
    | AutoMovieCliReviewTypes.IRebindMark,
  previous: IAutoMovieCliReviewObservation | null,
): IReviewPick | null {
  const earlier: IAutoMovieCliReviewObservation.IPicks | undefined =
    previous?.picks;
  const points: string | null =
    options.pick ??
    (earlier === undefined
      ? null
      : earlier.points
          .map(
            (point: IAutoMovieInspectionPickPoint): string =>
              `${point.u}:${point.v}`,
          )
          .join(","));
  if (points === null) return null;
  if (options.requested.to !== null)
    throw new Error(
      options.pick === undefined
        ? "The earlier mark picks points, which need one instant; rebind it with --at"
        : "Review --pick needs one instant; select it with --at instead of --from and --to",
    );
  const module: string | null = options.module ?? earlier?.module ?? null;
  if (module === null)
    throw new Error(
      "Review --pick draws the subject; name its module with --module",
    );
  return {
    points,
    module,
    props:
      options.module === undefined
        ? (earlier?.props ?? null)
        : (options.props ?? null),
  };
}

/*
 * Draw the one capture cell of a pick: the `film` view of the subject at the
 * marked second, asking only the points, through `capture`; then take the
 * picks and the record's digest from the record it wrote.
 */
async function drawPicks(
  props: IDrawPicksProps,
): Promise<IAutoMovieCliReviewObservation.IPicks> {
  const { pick, root } = props;
  const captured: AutoMovieCliReviewTypes.IPickCaptureRecord =
    await props.capture([
      "--module",
      pick.module,
      ...(pick.props === null ? [] : ["--props", pick.props]),
      "--out",
      props.out,
      "--subject",
      props.subject,
      "--at",
      String(props.seconds),
      "--views",
      "film",
      "--pick",
      pick.points,
    ]);
  // The record keeps its request as text entries and each pick its own point.
  const written: unknown = JSON.parse(captured.text);
  const row: unknown =
    record(written) && Array.isArray(written.rows) && written.rows.length === 1
      ? written.rows[0]
      : null;
  const entry: unknown =
    record(written) && Array.isArray(written.request)
      ? written.request.find(
          (item: unknown): boolean => Array.isArray(item) && item[0] === "pick",
        )
      : undefined;
  const asked: number =
    Array.isArray(entry) && typeof entry[1] === "string"
      ? entry[1].split(",").length
      : 0;
  const { AutoMovieEngineCaptureRecord } = await import("@automovie/engine");
  const results: IAutoMovieInspectionPick[] | null =
    record(row) && row.success === true
      ? AutoMovieEngineCaptureRecord.picks(row.picks)
      : null;
  if (results === null || asked === 0 || results.length !== asked)
    throw new Error(
      `The pick capture record ${captured.file} does not hold one drawn cell answering every point`,
    );
  return {
    source: "current-source",
    points: results.map(
      (result: IAutoMovieInspectionPick): IAutoMovieInspectionPickPoint => ({
        ...result.point,
      }),
    ),
    seconds: props.seconds,
    module: pick.module,
    props: pick.props,
    record: relative(root, captured.file),
    sha256: await AutoMovieCliFile.hash(captured.file),
    results,
  };
}

/*
 * The receipt's lines for a mark's picks: their scope, the record that
 * reproduces them, and each point's hits nearest first.
 */
function describePicks(
  root: string,
  picks: IAutoMovieCliReviewObservation.IPicks,
): string {
  return [
    `picks: ${picks.source}. They describe the production as it builds now at ${picks.seconds} s; that the same source drew the delivered file is not proven unless its render report proves it.`,
    `pick record: ${path.join(root, picks.record)} sha256 ${picks.sha256}`,
    ...picks.results.map(
      (result: IAutoMovieInspectionPick, index: number): string =>
        `pick ${index + 1} at ${result.point.u}:${result.point.v}: ` +
        (result.hits.length === 0
          ? "nothing drawn"
          : result.hits
              .map(
                (hit: IAutoMovieInspectionPick["hits"][number]): string =>
                  `${hit.path} (node ${hit.node}${hit.bone === null ? "" : `, bone ${hit.bone.name}`})`,
              )
              .join(", then ")) +
        (result.skipped.length === 0
          ? ""
          : `; not read: ${result.skipped.join(", ")}`),
    ),
  ]
    .map((line: string): string => `${line}\n`)
    .join("");
}

async function hashReviewFile(
  file: string,
  previous: IAutoMovieCliReviewObservation | null,
): Promise<string> {
  try {
    return await AutoMovieCliFile.hash(file);
  } catch (cause) {
    if (previous === null || readErrorCode(cause) !== "ENOENT") throw cause;
    throw new Error(
      `Original review file is unavailable at ${file}. ${originalAddress(previous, null)}\n` +
        "Supply its archived copy with --file, or explicitly rebind using --file and --at or --from/--to.",
      { cause },
    );
  }
}

/*
 * Native clock terms verified by the successful delivery's continuous decode.
 */
interface IAutoMovieReviewClock {
  frameCount: number;
  timeBase: IAutoMovieDeliveryContentAudit.Ratio;
  ticksPerFrame: number;
}

/*
 * Verifies the render report corresponds to the current file.
 */
async function readPublishedReview(
  file: string,
  sha256: string,
): Promise<IReadPublishedReviewResult> {
  const report: unknown = await json(
    path.join(path.dirname(file), "render-report.json"),
  );
  if (
    !record(report) ||
    report.status !== "published" ||
    typeof report.video !== "string" ||
    path.basename(report.video) !== report.video ||
    typeof report.subject !== "string" ||
    report.subject.trim() === "" ||
    !record(report.source) ||
    report.source.sha256 !== sha256 ||
    !(await sameReviewFile(path.join(path.dirname(file), report.video), file))
  )
    throw new Error(
      `Review needs a published render-report.json matching the video name and SHA-256 beside ${file}`,
    );
  return {
    subject: report.subject,
    delivery: report.delivery,
    cut: report.cut,
  };
}

/*
 * Reads the complete native grid already established on the same encoded bytes.
 */
async function readClock(
  delivery: unknown,
  sha256: string,
): Promise<IAutoMovieReviewClock | null> {
  const { AutoMovieEngineFrameClock } = await import("@automovie/engine");
  if (
    !record(delivery) ||
    !record(delivery.source) ||
    delivery.source.sha256 !== sha256 ||
    !record(delivery.expected) ||
    !positiveInteger(delivery.expected.frameCount) ||
    !AutoMovieEngineFrameClock.isRatio(delivery.expected.frameRate) ||
    !record(delivery.streams) ||
    !record(delivery.streams.video)
  )
    return null;
  const video: Record<string, unknown> = delivery.streams.video;
  if (
    video.success !== true ||
    video.continuous !== true ||
    !record(video.start) ||
    !record(video.end) ||
    video.start.ticks !== 0 ||
    !positiveInteger(video.end.ticks) ||
    !AutoMovieEngineFrameClock.isRatio(video.start.timeBase) ||
    !AutoMovieEngineFrameClock.isRatio(video.end.timeBase) ||
    video.end.timeBase[0] !== video.start.timeBase[0] ||
    video.end.timeBase[1] !== video.start.timeBase[1]
  )
    return null;
  const count: number = delivery.expected.frameCount;
  const timeBase: IAutoMovieDeliveryContentAudit.Ratio = video.start.timeBase;
  const rate: IAutoMovieDeliveryContentAudit.Ratio =
    delivery.expected.frameRate;
  const ticksPerFrame: number | null = AutoMovieEngineFrameClock.ticksPerFrame(
    timeBase,
    rate,
  );
  if (
    ticksPerFrame === null ||
    AutoMovieEngineFrameClock.boundary(count, ticksPerFrame) !== video.end.ticks
  )
    return null;
  return { frameCount: count, timeBase, ticksPerFrame };
}

/*
 * Resolves a point or interval to the decoded frames intersecting its scope.
 */
function windowAt(
  clock: IAutoMovieReviewClock,
  requested: IAutoMovieCliReviewObservation["requested"],
): NonNullable<IAutoMovieCliReviewObservation["observed"]> {
  const end: number = reviewFileImplementationSeconds(clock, clock.frameCount);
  if (requested.from >= end || (requested.to !== null && requested.to > end))
    throw new Error(
      `Review position lies outside the published film's 0–${end} s`,
    );
  const firstBoundary: number = firstBoundaryAtOrAfter(clock, requested.from);
  const firstFrame: number =
    reviewFileImplementationSeconds(clock, firstBoundary) === requested.from
      ? firstBoundary
      : firstBoundary - 1;
  const endFrame: number =
    requested.to === null
      ? firstFrame + 1
      : firstBoundaryAtOrAfter(clock, requested.to);
  return {
    firstFrame,
    endFrame,
    frameCount: clock.frameCount,
    start: {
      ticks: firstFrame * clock.ticksPerFrame,
      timeBase: clock.timeBase,
    },
    end: { ticks: endFrame * clock.ticksPerFrame, timeBase: clock.timeBase },
  };
}

/*
 * Finds the first native clock boundary at or above a film second.
 */
function firstBoundaryAtOrAfter(
  clock: IAutoMovieReviewClock,
  time: number,
): number {
  let first: number = 0;
  let last: number = clock.frameCount;
  while (first < last) {
    const middle: number = first + Math.floor((last - first) / 2);
    if (reviewFileImplementationSeconds(clock, middle) < time) first = middle + 1;
    else last = middle;
  }
  return first;
}

/*
 * Seconds relative to the published presentation zero, derived from native
 * ticks.
 */
function reviewFileImplementationSeconds(clock: IAutoMovieReviewClock, frame: number): number {
  return timestampSeconds({
    ticks: frame * clock.ticksPerFrame,
    timeBase: clock.timeBase,
  });
}

/*
 * Seconds represented by an exact timestamp, for display and request lookup.
 */
function timestampSeconds(
  time: IAutoMovieDeliveryContentAudit.ITimestamp,
): number {
  return (time.ticks * time.timeBase[0]) / time.timeBase[1];
}

/*
 * Identifies the one authored occurrence or exposes a cut boundary or overlap.
 */
function resolveCut(
  cut: unknown,
  clock: IAutoMovieReviewClock | null,
  observed: IAutoMovieCliReviewObservation["observed"],
): IAutoMovieCliReviewObservation["cut"] {
  if (
    !Array.isArray(cut) ||
    cut.length === 0 ||
    clock === null ||
    observed === null
  )
    return {
      success: false,
      type: "unavailable",
      reason: "No verified cut for this review window",
    };
  const start: number = reviewFileImplementationSeconds(
    clock,
    observed.firstFrame,
  );
  const end: number = reviewFileImplementationSeconds(clock, observed.endFrame);
  let selected: IResolveCutSelected | null = null;
  let nextFrame: number = 0;
  let touching: number = 0;
  for (const entry of cut as unknown[]) {
    if (
      !record(entry) ||
      !whole(entry.entry) ||
      typeof entry.shot !== "string" ||
      entry.shot.trim() === "" ||
      !nonnegative(entry.start) ||
      !nonnegative(entry.played) ||
      !Array.isArray(entry.liveFrames) ||
      entry.liveFrames.length !== 2 ||
      !whole(entry.liveFrames[0]) ||
      !whole(entry.liveFrames[1]) ||
      entry.liveFrames[0] !== nextFrame ||
      entry.liveFrames[1] < nextFrame
    )
      return {
        success: false,
        type: "unavailable",
        reason: "The published cut is incomplete",
      };
    nextFrame = entry.liveFrames[1];
    if (entry.start < end && start < entry.start + entry.played) touching++;
    if (
      entry.liveFrames[0] <= observed.firstFrame &&
      observed.endFrame <= entry.liveFrames[1]
    )
      selected = { entry: entry.entry, shot: entry.shot };
  }
  if (nextFrame !== clock.frameCount)
    return {
      success: false,
      type: "unavailable",
      reason: "The published cut does not cover the decoded frames",
    };
  return selected === null || touching !== 1
    ? {
        success: false,
        type: "ambiguous",
        reason: "The marked window crosses an edit or transition",
      }
    : { success: true, ...selected };
}

/*
 * Extracts a few adjacent stills from the verified original, using the file
 * capture planner.
 */
async function replay(props: IReplayProps): Promise<void> {
  const { mark, root, out, file } = props;
  process.stdout.write(
    `review source: ${file}\n${reviewFileImplementationAddress(mark)}\n`,
  );
  if (mark.observed === null) return;
  const { firstFrame, endFrame, frameCount } = mark.observed;
  const frames: number[] = [
    ...new Set([
      Math.max(0, firstFrame - 1),
      firstFrame,
      endFrame - 1,
      Math.min(frameCount - 1, endFrame),
    ]),
  ];
  const render: typeof Render = AutoMovieCliProduction.loadModule<typeof Render>(
    root,
    "@automovie/render",
  );
  const ffmpeg: string = resolveFfmpeg({
    env: props.env,
    load: (id: "ffmpeg-static"): AutoMovieFfmpegStaticPath =>
      AutoMovieCliProduction.loadModule<AutoMovieFfmpegStaticPath>(root, id),
  });
  await fs.mkdir(out, { recursive: true });
  const directory: string = await fs.mkdtemp(path.join(out, "frames-"));
  try {
    await runFfmpeg(
      ffmpeg,
      render.AutoMovieRenderCapture.planVideoFrames({
        file,
        frames,
        directory,
      }),
    );
    if ((await AutoMovieCliFile.hash(file)) !== mark.sha256)
      throw new Error("The reviewed file changed during capture");
    const paths: string[] = frames.map((_: number, index: number): string =>
      path.join(directory, "s" + index.toString().padStart(5, "0") + ".png"),
    );
    for (const output of paths)
      if (!(await fs.stat(output)).isFile())
        throw new Error(`The decoder did not write ${output}`);
    process.stdout.write(
      paths
        .map(
          (output: string, index: number): string =>
            `frame ${frames[index]}: ${output}\n`,
        )
        .join(""),
    );
  } catch (cause) {
    await fs.rm(directory, { recursive: true });
    throw cause;
  }
}

/*
 * A short display address keeps the request distinct from native frame
 * coverage.
 */
function reviewFileImplementationAddress(mark: IAutoMovieCliReviewObservation): string {
  const { requested, observed } = mark;
  const position: string =
    requested.to === null
      ? `requested ${requested.from} s`
      : `requested ${requested.from}–${requested.to} s`;
  return observed === null
    ? `${position}. ${mark.unavailable}`
    : `${position}. Frames ${observed.firstFrame}–${observed.endFrame - 1}, PTS ${observed.start.ticks}–${observed.end.ticks} at ${observed.start.timeBase.join("/")} s per tick`;
}

/*
 * Reports the old address and any verified absence from a replacement cut.
 */
function originalAddress(
  old: IAutoMovieCliReviewObservation,
  replacement: IOriginalAddressReplacement | null,
): string {
  const description = `Original ${old.file}. ${reviewFileImplementationAddress(old)}.`;
  if (!old.cut.success) return `${description} Cut: ${old.cut.reason}.`;
  const { entry, shot } = old.cut;
  const occurrence = `${description} Cut: entry ${entry} (${shot}).`;
  return replacement?.subject === old.subject &&
    Array.isArray(replacement.cut) &&
    replacement.cut.length > 0 &&
    replacement.cut.every(
      (item: unknown): boolean =>
        record(item) &&
        typeof item.shot === "string" &&
        item.shot.trim() !== "" &&
        item.shot !== shot,
    )
    ? `${occurrence} Shot ${shot} is absent from the replacement cut.`
    : occurrence;
}

/*
 * Reads JSON with a useful filename on a missing or malformed record.
 */
async function json(file: string): Promise<unknown> {
  try {
    return JSON.parse(await fs.readFile(file, "utf8"));
  } catch (cause) {
    throw new Error(`Could not read review evidence at ${file}`, { cause });
  }
}

/*
 * Production-relative when possible, with stable slash syntax on disk.
 */
function relative(root: string, file: string): string {
  return path.relative(root, file).split(path.sep).join("/");
}

/*
 * A decoded JSON object.
 */
function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/*
 * A positive safe integer clock term.
 */
function positiveInteger(value: unknown): value is number {
  return whole(value) && value > 0;
}

/*
 * A nonnegative safe integer frame or occurrence index.
 */
function whole(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

/*
 * A nonnegative film second.
 */
function nonnegative(value: unknown): value is number {
  return typeof value === "number" && value >= 0;
}

interface IReadPublishedReviewResult {
  subject: string;
  delivery: unknown;
  cut: unknown;
}

interface IResolveCutSelected {
  entry: number;
  shot: string;
}

interface IReplayProps {
  root: string;
  env: Readonly<Record<string, string | undefined>>;
  out: string;
  file: string;
  mark: IAutoMovieCliReviewObservation;
}

interface IOriginalAddressReplacement {
  subject: string;
  cut: unknown;
}

/*
 * The points a mark picks and what draws them.
 */
interface IReviewPick {
  /*
   * The points as the `pick` request key spells them.
   */
  points: string;

  /*
   * The subject module, production-relative.
   */
  module: string;

  /*
   * The props file handed to the module, or null for none.
   */
  props: string | null;
}

/*
 * One pick's cell: the points, the subject and second, and where it goes.
 */
interface IDrawPicksProps {
  /*
   * The points and module.
   */
  pick: IReviewPick;

  /*
   * The production root.
   */
  root: string;

  /*
   * The published subject's name.
   */
  subject: string;

  /*
   * The film second drawn.
   */
  seconds: number;

  /*
   * The capture folder, inside the mark's own.
   */
  out: string;

  /*
   * The capture that draws the cell.
   */
  capture: AutoMovieCliReviewTypes.PickCapture;
}

/*
 * The part of `playwright-core`'s `chromium` a playback recording calls.
 */
interface IRecordingChromium {
  launch(
    options: IRecordingChromium.ILaunchOptions,
  ): Promise<IRecordingBrowser>;
}

/** Named shapes of `IRecordingChromium`. */
namespace IRecordingChromium {
  export interface ILaunchOptions {
    headless: true;
    args: string[];
    executablePath?: string;
  }
}

/*
 * A launched browser that opens recording contexts.
 */
interface IRecordingBrowser {
  newContext(
    options: IRecordingBrowser.INewContextOptions,
  ): Promise<IRecordingContext>;
  close(): Promise<void>;
}

/** Named shapes of `IRecordingBrowser`. */
namespace IRecordingBrowser {
  export interface INewContextOptions {
    viewport: IRecordingBrowser.INewContextOptionsViewport;
    recordVideo: IRecordingBrowser.INewContextOptionsRecordVideo;
  }

  export interface INewContextOptionsRecordVideo {
    dir: string;
    size: IRecordingBrowser.INewContextOptionsRecordVideoSize;
  }

  export interface INewContextOptionsViewport {
    width: number;
    height: number;
  }

  export interface INewContextOptionsRecordVideoSize {
    width: number;
    height: number;
  }
}

/*
 * A recording browser context.
 */
interface IRecordingContext {
  newPage(): Promise<IRecordingPage>;
  close(): Promise<void>;
}

/*
 * The page calls a recording makes.
 */
interface IRecordingPage {
  on(event: "pageerror", listener: (error: Error) => void): unknown;
  goto(url: string, options: IRecordingPage.IGotoOptions): Promise<unknown>;
  getByRole(
    role: "button",
    options: IRecordingPage.IGetByRoleOptions,
  ): IRecordingLocator;
  locator(
    selector: string,
    options: IRecordingPage.ILocatorOptions,
  ): IRecordingLocator;
  waitForTimeout(milliseconds: number): Promise<void>;
  video(): IRecordingPage.IVideoResult | null;
}

/** Named shapes of `IRecordingPage`. */
namespace IRecordingPage {
  export interface IGotoOptions {
    waitUntil: "domcontentloaded";
    timeout: number;
  }

  export interface IGetByRoleOptions {
    name: string;
    exact: true;
  }

  export interface ILocatorOptions {
    hasText: RegExp;
  }

  export interface IVideoResult {
    path(): Promise<string>;
  }
}

/*
 * A located element.
 */
interface IRecordingLocator {
  first(): IRecordingLocator;
  waitFor(options: IRecordingLocator.IWaitForOptions): Promise<void>;
  click(): Promise<void>;
  innerText(): Promise<string>;
}

interface IRecordPlaybackImplementationViewport {
  width: number;
  height: number;
}

interface IRecordPlaybackImplementationReading {
  elapsedSeconds: number;
  text: string;
}

interface IRecordPlaybackImplementationVideo {
  path(): Promise<string>;
}

/** Named shapes of `IRecordingLocator`. */
namespace IRecordingLocator {
  export interface IWaitForOptions {
    timeout: number;
  }
}

/*
 * Nonempty text remains distinguishable from an absent value.
 */
function readReviewObservationText(value: unknown): value is string {
  return typeof value === "string" && value.trim() !== "";
}

/*
 * An index in a nonnegative output frame grid.
 */
function readReviewObservationIndex(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

/*
 * An explicitly requested film second.
 */
function readReviewObservationSecond(value: unknown): value is number {
  return typeof value === "number" && value >= 0;
}

/*
 * An exact timestamp with two positive rational clock terms.
 */
function timestamp(
  value: unknown,
): value is IAutoMovieDeliveryContentAudit.ITimestamp {
  return (
    record(value) &&
    Number.isSafeInteger(value.ticks) &&
    Array.isArray(value.timeBase) &&
    value.timeBase.length === 2 &&
    value.timeBase.every((term: unknown): boolean => readReviewObservationIndex(term) && term > 0)
  );
}

/*
 * Validates the receipt's selected frame bounds and consistent native clock.
 */
function readReviewObservationObserved(
  value: unknown,
  from: number,
  to: number | null,
): value is NonNullable<IAutoMovieCliReviewObservation["observed"]> {
  if (
    !record(value) ||
    !readReviewObservationIndex(value.firstFrame) ||
    !readReviewObservationIndex(value.endFrame) ||
    !readReviewObservationIndex(value.frameCount) ||
    value.firstFrame >= value.endFrame ||
    value.endFrame > value.frameCount ||
    !timestamp(value.start) ||
    !timestamp(value.end) ||
    value.start.timeBase[0] !== value.end.timeBase[0] ||
    value.start.timeBase[1] !== value.end.timeBase[1] ||
    value.start.ticks < 0 ||
    value.end.ticks <= value.start.ticks
  )
    return false;
  const ticks: number = value.end.ticks - value.start.ticks;
  const frames: number = value.endFrame - value.firstFrame;
  const stride: number = ticks / frames;
  const [numerator, denominator] = value.start.timeBase;
  const start: number = (value.start.ticks * numerator) / denominator;
  const afterFirst: number =
    ((value.start.ticks + stride) * numerator) / denominator;
  const beforeEnd: number =
    ((value.end.ticks - stride) * numerator) / denominator;
  const end: number = (value.end.ticks * numerator) / denominator;
  return (
    Number.isSafeInteger(stride) &&
    BigInt(value.start.ticks) === BigInt(value.firstFrame) * BigInt(stride) &&
    start <= from &&
    from < afterFirst &&
    (to === null ? frames === 1 : beforeEnd < to && to <= end)
  );
}

/*
 * An assigned occurrence or an explicit limit on assignment.
 */
function readReviewObservationCut(value: unknown): value is IAutoMovieCliReviewObservation["cut"] {
  return (
    record(value) &&
    (value.success === true
      ? readReviewObservationIndex(value.entry) && readReviewObservationText(value.shot)
      : value.success === false &&
        (value.type === "ambiguous" || value.type === "unavailable") &&
        readReviewObservationText(value.reason))
  );
}

/*
 * The input shape and cross-field admission of a stored mark.
 */
function admitted(
  value: Record<string, unknown>,
): value is Record<string, unknown> & IAutoMovieCliReviewObservation {
  if (
    value.version !== 1 ||
    !readReviewObservationText(value.subject) ||
    !readReviewObservationText(value.file) ||
    typeof value.sha256 !== "string" ||
    !/^[0-9a-f]{64}$/u.test(value.sha256) ||
    !readReviewObservationText(value.note) ||
    !(value.previous === null || readReviewObservationText(value.previous)) ||
    !record(value.requested) ||
    !readReviewObservationSecond(value.requested.from) ||
    (value.requested.to !== null &&
      (!readReviewObservationSecond(value.requested.to) ||
        value.requested.to <= value.requested.from)) ||
    !readReviewObservationCut(value.cut)
  )
    return false;
  if (
    !(
      (value.reviewer === null &&
        value.decision === null &&
        value.viewed === null) ||
      (readReviewObservationText(value.reviewer) &&
        (value.decision === "accepted" || value.decision === "needs-repair") &&
        (value.viewed === "still" ||
          (value.requested.to !== null &&
            (value.viewed === "playback" || value.viewed === "listening"))))
    )
  )
    return false;
  if ("picks" in value && !(value.requested.to === null && readReviewObservationPicks(value.picks)))
    return false;
  return value.observed === null
    ? readReviewObservationText(value.unavailable) &&
        !value.cut.success &&
        value.cut.type === "unavailable"
    : value.unavailable === null &&
        readReviewObservationObserved(value.observed, value.requested.from, value.requested.to);
}

/*
 * A mark's picks: their current-source scope, the points and one answer per
 * point, and the module, record and digest that reproduce them.
 */
function readReviewObservationPicks(value: unknown): value is IAutoMovieCliReviewObservation.IPicks {
  return (
    record(value) &&
    value.source === "current-source" &&
    Array.isArray(value.points) &&
    value.points.length !== 0 &&
    value.points.every(
      (point: unknown): boolean =>
        record(point) &&
        typeof point.u === "number" &&
        typeof point.v === "number",
    ) &&
    readReviewObservationSecond(value.seconds) &&
    readReviewObservationText(value.module) &&
    (value.props === null || readReviewObservationText(value.props)) &&
    readReviewObservationText(value.record) &&
    typeof value.sha256 === "string" &&
    /^[0-9a-f]{64}$/u.test(value.sha256) &&
    Array.isArray(value.results) &&
    value.results.length === value.points.length &&
    value.results.every(
      (result: unknown): boolean =>
        record(result) &&
        Array.isArray(result.hits) &&
        Array.isArray(result.skipped),
    )
  );
}
