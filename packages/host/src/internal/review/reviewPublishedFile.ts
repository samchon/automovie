import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieDeliveryContentAudit,
  IAutoMovieFilmFrameClock,
  IAutoMovieInspectionPick,
  IAutoMovieInspectionPickPoint,
  IAutoMovieProductionFrameRate,
} from "@automovie/interface";
import type * as Render from "@automovie/render";
import { randomUUID } from "node:crypto";
import * as fs from "node:fs/promises";
import * as path from "node:path";

import type { AutoMovieHostReview } from "../../review/AutoMovieHostReview";
import type { IAutoMovieHostReviewObservation } from "../../review/IAutoMovieHostReviewObservation";
import { checkInterruption } from "../command/checkInterruption";
import { resolveFfmpeg } from "../ffmpeg/resolveFfmpeg";
import { runFfmpeg } from "../ffmpeg/runFfmpeg";
import { stopFfmpegOnAbort } from "../ffmpeg/stopFfmpegOnAbort";
import type { InstalledFileHash } from "../file/InstalledFileHash";
import { createInstalledFileHash } from "../file/createInstalledFileHash";
import { hashFile } from "../file/hashFile";
import { hashPresent } from "../file/hashPresent";
import { readErrorCode } from "../file/readErrorCode";
import { loadProductionDependency } from "../production/imports/loadProductionDependency";
import { PRODUCTION_FILES } from "../production/layout/PRODUCTION_FILES";
import { readProductionLayout } from "../production/layout/readProductionLayout";
import type { IRenderReport } from "../render/IRenderReport";
import type { IRenderReportReading } from "../render/IRenderReportReading";
import { readRenderReport } from "../render/readRenderReport";
import type { IResolvedReviewCut } from "./IResolvedReviewCut";
import { captureReviewPick } from "./captureReviewPick";
import { readReviewObservation } from "./readReviewObservation";
import { record } from "./record";
import { sameReviewFile } from "./sameReviewFile";

/** Read and record a review of a published file. */
export async function reviewPublishedFile(
  props: AutoMovieHostReview.IReviewFileProps,
): Promise<IAutoMovieHostReviewObservation> {
  const { root, options }: AutoMovieHostReview.IReviewFileProps = props;
  const out: string = path.resolve(
    root,
    options.out ?? path.join(readProductionLayout(root).reviews, randomUUID()),
  );

  if (options.type === "replay") {
    const previous: IAutoMovieHostReviewObservation = readReviewObservation(
      await json(path.resolve(root, options.mark)),
    );
    const file: string = path.resolve(root, options.file ?? previous.file);
    const hash: InstalledFileHash = createInstalledFileHash();
    const sha256: string = await hashReviewFile(file, previous, hash);
    if (sha256 !== previous.sha256) {
      const replacement: IReadPublishedReviewResult | null =
        await readPublishedReview(file, sha256).catch((): null => null);
      process.stdout.write(
        `Stale review file at ${file}. Expected SHA-256 ${previous.sha256}, found ${sha256}. ` +
          `${originalAddress(previous, replacement)}\n` +
          "The frames below are those of the present file at the marked frame numbers. " +
          "Supply the original with --file, or explicitly rebind using --file and --at or --from/--to.\n",
      );
    }
    await replay({ ...props, out, file, sha256, hash, mark: previous });
    return previous;
  }

  let previous: IAutoMovieHostReviewObservation | null;
  let note: string;
  if (options.type === "rebind") {
    previous = readReviewObservation(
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
  const report: IReadPublishedReviewResult = await readPublishedReview(
    file,
    sha256,
  );
  if (previous !== null && previous.subject !== report.subject)
    throw new Error(
      `Review rebind needs the same subject, ${previous.subject}, but this delivery reports ${report.subject}`,
    );

  const clock: IAutoMovieReviewClock | null = await readClock(
    report.delivery,
    sha256,
  );
  const observed: IAutoMovieHostReviewObservation["observed"] =
    clock === null ? null : windowAt(clock, options.requested);
  const mark: IAutoMovieHostReviewObservation = {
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
  let undrawn: string | null = null;
  if (pick !== null) {
    const picks: IAutoMovieHostReviewObservation.IPicks | AutoMovieHostReview.IPickCaptureMiss = await drawPicks({
      pick,
      root,
      subject: report.subject,
      // The first decoded frame the mark observes, or the asked second.
      seconds:
        observed === null
          ? options.requested.from
          : timestampSeconds(observed.start),
      out: path.join(out, "pick"),
      capture: props.capture ?? captureReviewPick(root, props.env, props.signal),
    });
    if ("reason" in picks) undrawn = picks.reason;
    else mark.picks = picks;
  }
  readReviewObservation(mark);
  await checkInterruption(props.signal);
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
      (undrawn === null
        ? ""
        : `picks: none, the picked cell was not drawn: ${undrawn}\n`) +
      (mark.picks === undefined ? "" : describePicks(root, mark.picks)),
  );
  return mark;
}

/**
 * The points to pick and the module to draw them from: the operation's own, or
 * a rebound mark's again. A pick needs one instant and a module.
 */
function readPick(
  options: AutoMovieHostReview.ICreateMark | AutoMovieHostReview.IRebindMark,
  previous: IAutoMovieHostReviewObservation | null,
): IReviewPick | null {
  const earlier: IAutoMovieHostReviewObservation.IPicks | undefined =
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
    view: options.view ?? earlier?.view ?? "film",
    module,
    props:
      options.module === undefined
        ? (earlier?.props ?? null)
        : (options.props ?? null),
  };
}

/**
 * Draw the one capture cell of a pick: the picked view of the subject at the
 * marked second, asking only the points, through `capture`; then take the
 * picks and the record's digest from the record it wrote. A cell that was not
 * drawn gives its reason.
 */
async function drawPicks(
  props: IDrawPicksProps,
): Promise<IAutoMovieHostReviewObservation.IPicks | AutoMovieHostReview.IPickCaptureMiss> {
  const { pick, root }: IDrawPicksProps = props;
  const captured: Awaited<ReturnType<AutoMovieHostReview.IPickCapture>> = await props.capture(
    {
      module: pick.module,
      props: pick.props,
      out: props.out,
      subject: props.subject,
      seconds: props.seconds,
      view: pick.view,
      points: pick.points,
    },
  );
  if ("reason" in captured) return captured;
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
  const { AutoMovieGeometryCaptureRecord } = await import(
    "@automovie/geometry"
  );
  const results: IAutoMovieInspectionPick[] | null =
    record(row) && row.success === true
      ? AutoMovieGeometryCaptureRecord.picks(row.picks)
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
    view: pick.view,
    seconds: props.seconds,
    module: pick.module,
    props: pick.props,
    record: relative(root, captured.file),
    sha256: await hashFile(captured.file),
    results,
  };
}

/**
 * The receipt's lines for a mark's picks: their scope, the record that
 * reproduces them, and each point's hits nearest first.
 */
function describePicks(
  root: string,
  picks: IAutoMovieHostReviewObservation.IPicks,
): string {
  return [
    `picks: ${picks.source}. They describe the production as it builds now in the ${picks.view ?? "film"} view at ${picks.seconds} s; that the same source drew the delivered file is not proven unless its render report proves it.`,
    `pick record: ${path.join(root, picks.record)} sha256 ${picks.sha256}`,
    ...picks.results.map(
      (result: IAutoMovieInspectionPick, index: number): string =>
        `pick ${index + 1} at ${result.point.u}:${result.point.v}: ` +
        (result.hits.length === 0
          ? "nothing drawn"
          : result.hits
              .map(describePickHit)
              .join(", then ")) +
        (result.skipped.length === 0
          ? ""
          : `; not read: ${result.skipped.join(", ")}`) +
        (result.failures ?? [])
          .map(
            ({
              describer,
              path: object,
              message,
            }: IAutoMovieInspectionPick.IFailure): string =>
              `; ${describer} could not tell of ${object}: ${message}`,
          )
          .join(""),
    ),
  ]
    .map((line: string): string => `${line}\n`)
    .join("");
}

/** One hit's path with everything its owners tell of it. */
function describePickHit(
  hit: IAutoMovieInspectionPick["hits"][number],
): string {
  const told: string = hit.attributes
    .map(
      ({
        label,
        value,
        unit,
      }: (typeof hit.attributes)[number]): string =>
        `${label} ${value}${unit === undefined ? "" : ` ${unit}`}`,
    )
    .join(", ");
  return told === "" ? hit.path : `${hit.path} (${told})`;
}

async function hashReviewFile(
  file: string,
  previous: IAutoMovieHostReviewObservation | null,
  hash: InstalledFileHash = createInstalledFileHash(),
): Promise<string> {
  try {
    return await hashPresent(hash, file);
  } catch (cause) {
    if (previous === null || readErrorCode(cause) !== "ENOENT") throw cause;
    throw new Error(
      `Original review file is unavailable at ${file}. ${originalAddress(previous, null)}\n` +
        "Supply its archived copy with --file, or explicitly rebind using --file and --at or --from/--to.",
      { cause },
    );
  }
}

/**
 * Native clock terms verified by the successful delivery's continuous decode.
 */
interface IAutoMovieReviewClock {
  frameCount: number;
  timeBase: IAutoMovieDeliveryContentAudit.Ratio;
  ticksPerFrame: number;
}

/**
 * Verifies the render report corresponds to the current file.
 */
async function readPublishedReview(
  file: string,
  sha256: string,
): Promise<IReadPublishedReviewResult> {
  const reading: IRenderReportReading = await readRenderReport(
    path.join(path.dirname(file), PRODUCTION_FILES.report),
    PRODUCTION_FILES.report,
  );
  if (!reading.success)
    throw new Error(`Review needs the report of ${file}: ${reading.reason}`);
  const { report }: IRenderReportReading.ISuccess = reading;
  if (
    report.status !== "published" ||
    report.subject === null ||
    report.video === null ||
    report.source?.sha256 !== sha256 ||
    !(await sameReviewFile(path.join(path.dirname(file), report.video), file))
  )
    throw new Error(
      `Review needs a published ${PRODUCTION_FILES.report} matching the video name and SHA-256 beside ${file}`,
    );
  return {
    subject: report.subject,
    delivery: report.delivery,
    cut: report.cut,
  };
}

/**
 * Reads the complete native grid already established on the same encoded bytes.
 */
async function readClock(
  delivery: IRenderReport["delivery"],
  sha256: string,
): Promise<IAutoMovieReviewClock | null> {
  if (
    delivery === null ||
    delivery.source.sha256 !== sha256 ||
    delivery.expected.frameCount === 0
  )
    return null;
  const { video }: typeof delivery.streams = delivery.streams;
  if (
    !video.success ||
    !video.continuous ||
    video.start.ticks !== 0 ||
    video.end.ticks <= 0 ||
    video.end.timeBase[0] !== video.start.timeBase[0] ||
    video.end.timeBase[1] !== video.start.timeBase[1]
  )
    return null;
  const count: number = delivery.expected.frameCount;
  const timeBase: IAutoMovieDeliveryContentAudit.Ratio = video.start.timeBase;
  const clock: IAutoMovieFilmFrameClock = AutoMovieCompiler.statelessFilm().clock;
  const rate: IAutoMovieProductionFrameRate | null = clock.rate(
    delivery.expected.frameRate,
  ).value;
  const ticksPerFrame: number | null = rate &&
    clock.ticksPerFrame(timeBase, rate).value;
  if (
    ticksPerFrame === null ||
    clock.boundary(count, ticksPerFrame).value !== video.end.ticks
  )
    return null;
  return { frameCount: count, timeBase, ticksPerFrame };
}

/**
 * Resolves a point or interval to the decoded frames intersecting its scope.
 */
function windowAt(
  clock: IAutoMovieReviewClock,
  requested: IAutoMovieHostReviewObservation["requested"],
): NonNullable<IAutoMovieHostReviewObservation["observed"]> {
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

/**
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
    if (reviewFileImplementationSeconds(clock, middle) < time)
      first = middle + 1;
    else last = middle;
  }
  return first;
}

/**
 * Seconds relative to the published presentation zero, derived from native
 * ticks.
 */
function reviewFileImplementationSeconds(
  clock: IAutoMovieReviewClock,
  frame: number,
): number {
  return timestampSeconds({
    ticks: frame * clock.ticksPerFrame,
    timeBase: clock.timeBase,
  });
}

/**
 * Seconds represented by an exact timestamp, for display and request lookup.
 */
function timestampSeconds(
  time: IAutoMovieDeliveryContentAudit.ITimestamp,
): number {
  return (time.ticks * time.timeBase[0]) / time.timeBase[1];
}

/**
 * Identifies the one authored occurrence or exposes a cut boundary or overlap.
 */
function resolveCut(
  cut: unknown,
  clock: IAutoMovieReviewClock | null,
  observed: IAutoMovieHostReviewObservation["observed"],
): IAutoMovieHostReviewObservation["cut"] {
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
  for (const [index, entry] of (cut as unknown[]).entries()) {
    if (
      !record(entry) ||
      typeof entry.entryId !== "string" ||
      entry.entryId.trim() === "" ||
      !nonnegative(entry.start) ||
      !nonnegative(entry.end) ||
      !nonnegative(entry.activeStart) ||
      !nonnegative(entry.activeEnd) ||
      entry.activeStart > entry.start ||
      entry.end < entry.start ||
      entry.end > entry.activeEnd ||
      (entry.type === "gap"
        ? entry.play !== null
        : entry.type !== "play" ||
          !record(entry.play) ||
          typeof entry.play.shotId !== "string" ||
          entry.play.shotId.trim() === "") ||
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
    // Compare plain edit boundaries on exact integer frames so rational frame
    // rates (such as 24000/1001) cannot bleed 1 ULP into an adjacent cut entry,
    // while keeping seconds comparison whenever a transition extends activeStart
    // or activeEnd past the entry's own edit span.
    const startsBeforeEnd: boolean =
      entry.activeStart === entry.start
        ? entry.liveFrames[0] < observed.endFrame
        : entry.activeStart < end;
    const endsAfterStart: boolean =
      entry.activeEnd === entry.end
        ? observed.firstFrame < entry.liveFrames[1]
        : start < entry.activeEnd;
    if (startsBeforeEnd && endsAfterStart) touching++;
    if (
      record(entry.play) && typeof entry.play.shotId === "string" &&
      entry.liveFrames[0] <= observed.firstFrame &&
      observed.endFrame <= entry.liveFrames[1]
    )
      selected = { entry: index, shot: entry.play.shotId };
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

/**
 * Extracts a few adjacent stills from the file, using the file capture planner.
 * A frame that a shorter file does not have is named.
 */
async function replay(props: IReplayProps): Promise<void> {
  const { mark, root, out, file, sha256, hash }: IReplayProps = props;
  process.stdout.write(
    `review source: ${file}\n${reviewFileImplementationAddress(mark)}\n`,
  );
  if (mark.observed === null) return;
  const {
    firstFrame,
    endFrame,
    frameCount,
  }: IAutoMovieHostReviewObservation.IObserved = mark.observed;
  const frames: number[] = [
    ...new Set([
      Math.max(0, firstFrame - 1),
      firstFrame,
      endFrame - 1,
      Math.min(frameCount - 1, endFrame),
    ]),
  ];
  const render: typeof Render = loadProductionDependency<typeof Render>(
    root,
    "@automovie/render",
  );
  const ffmpeg: string = resolveFfmpeg({
    env: props.env,
    load: (id: "ffmpeg-static"): string | null =>
      loadProductionDependency<string | null>(root, id),
  });
  await fs.mkdir(out, { recursive: true });
  const directory: string = await fs.mkdtemp(path.join(out, "frames-"));
  try {
    const plan: Render.AutoMovieRenderCapture.IVideoFramesPlan =
      render.AutoMovieRenderCapture.planVideoFrames({
        file,
        frames,
        directory,
      });
    await stopFfmpegOnAbort(runFfmpeg, props.signal)(ffmpeg, plan.arguments);
    if ((await hashPresent(hash, file)) !== sha256)
      throw new Error("The reviewed file changed during capture");
    const stills: readonly (readonly [number, string])[] = [
      ...plan.files,
    ].map(([frame, name]: [number, string]): [number, string] => [
      frame,
      path.join(directory, name),
    ]);
    const written: ReadonlySet<string> = new Set(await fs.readdir(directory));
    if (written.size === 0)
      throw new Error(`The decoder wrote none of the frames ${frames.join(", ")} of ${file}`);
    process.stdout.write(
      stills
        .map(([frame, output]: readonly [number, string]): string =>
          written.has(path.basename(output))
            ? `frame ${frame}: ${output}\n`
            : `frame ${frame}: the file has no such frame\n`,
        )
        .join(""),
    );
  } catch (cause) {
    await fs.rm(directory, { recursive: true });
    throw cause;
  }
}

/**
 * A short display address keeps the request distinct from native frame
 * coverage.
 */
function reviewFileImplementationAddress(
  mark: IAutoMovieHostReviewObservation,
): string {
  const { requested, observed }: IAutoMovieHostReviewObservation = mark;
  const position: string =
    requested.to === null
      ? `requested ${requested.from} s`
      : `requested ${requested.from}–${requested.to} s`;
  if (observed === null) return `${position}. ${mark.unavailable}`;
  const frames: string =
    observed.endFrame - observed.firstFrame === 1
      ? `Frame ${observed.firstFrame}`
      : `Frames ${observed.firstFrame}–${observed.endFrame - 1}`;
  return `${position}. ${frames}, PTS ${observed.start.ticks}–${observed.end.ticks} at ${observed.start.timeBase.join("/")} s per tick`;
}

/**
 * Reports the old address and any verified absence from a replacement cut.
 */
function originalAddress(
  old: IAutoMovieHostReviewObservation,
  replacement: IOriginalAddressReplacement | null,
): string {
  const description: string = `Original ${old.file}, ${reviewFileImplementationAddress(old)}.`;
  if (!old.cut.success) return `${description} Cut: ${old.cut.reason}.`;
  const { entry, shot }: IResolvedReviewCut = old.cut;
  const occurrence: string = `${description} Cut: entry ${entry} (${shot}).`;
  return replacement?.subject === old.subject &&
    Array.isArray(replacement.cut) &&
    replacement.cut.length > 0 &&
    replacement.cut.every(
      (item: unknown): boolean =>
        record(item) &&
        ((item.type === "gap" && item.play === null) ||
          (item.type === "play" && record(item.play) &&
            typeof item.play.shotId === "string" &&
            item.play.shotId.trim() !== "" &&
            item.play.shotId !== shot)),
    )
    ? `${occurrence} Shot ${shot} is absent from the replacement cut.`
    : occurrence;
}

/**
 * Reads JSON with a useful filename on a missing or malformed record.
 */
async function json(file: string): Promise<unknown> {
  try {
    return JSON.parse(await fs.readFile(file, "utf8"));
  } catch (cause) {
    throw new Error(`Could not read review evidence at ${file}`, { cause });
  }
}

/**
 * Production-relative when possible, with stable slash syntax on disk.
 */
function relative(root: string, file: string): string {
  return path.relative(root, file).split(path.sep).join("/");
}

/**
 * A nonnegative safe integer frame or occurrence index.
 */
function whole(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

/**
 * A nonnegative film second.
 */
function nonnegative(value: unknown): value is number {
  return typeof value === "number" && value >= 0;
}

interface IReadPublishedReviewResult {
  subject: string;
  delivery: IRenderReport["delivery"];
  cut: IRenderReport["cut"];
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

  /** Digest of the file as it is shown. */
  sha256: string;

  /** Reads the file again only when it has changed. */
  hash: InstalledFileHash;
  mark: IAutoMovieHostReviewObservation;
  signal?: AbortSignal;
}

interface IOriginalAddressReplacement {
  subject: string;
  cut: unknown;
}

/**
 * The points a mark picks and what draws them.
 */
interface IReviewPick {
  /**
   * The points as the `pick` request key spells them.
   */
  points: string;

  /**
   * The view the points lie in, as the `views` request key spells it.
   */
  view: string;

  /**
   * The subject module, production-relative.
   */
  module: string;

  /**
   * The props file handed to the module, or null for none.
   */
  props: string | null;
}

/**
 * One pick's cell: the points, the subject and second, and where it goes.
 */
interface IDrawPicksProps {
  /**
   * The points and module.
   */
  pick: IReviewPick;

  /**
   * The production root.
   */
  root: string;

  /**
   * The published subject's name.
   */
  subject: string;

  /**
   * The film second drawn.
   */
  seconds: number;

  /**
   * The capture folder, inside the mark's own.
   */
  out: string;

  /**
   * The capture that draws the cell.
   */
  capture: AutoMovieHostReview.IPickCapture;
}
