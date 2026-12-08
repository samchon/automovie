import { AutoMovieEngineSound } from "@automovie/engine";
import type {
  IAutoMovieCaptureSubject,
  IAutoMovieControlRecord,
  IAutoMovieDeliveryContentAudit,
  IAutoMovieDialogueLipSync,
  IAutoMovieDrawnVideoResult,
} from "@automovie/interface";
import type {
  IAutoMovieRenderDrawActivity,
  IAutoMovieRenderDrawnVideoProps,
} from "@automovie/render";
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import * as fs from "node:fs/promises";
import * as path from "node:path";

import type { AutoMovieCliRender } from "../../render/AutoMovieCliRender";
import type { IDeliveryProfileFinding } from "../delivery/IDeliveryProfileFinding";
import { auditDeliveryProfile } from "../delivery/auditDeliveryProfile";
import { decodeDelivery } from "../delivery/decodeDelivery";
import { runDeliveryReferenceDecode } from "../delivery/runDeliveryReferenceDecode";
import { runFfmpeg } from "../ffmpeg/runFfmpeg";
import { readErrorCode } from "../file/readErrorCode";
import { readProductionRevision } from "../production/readProductionRevision";
import { auditAlphaSamples } from "./auditAlphaSamples";
import { listReleaseFindings } from "./listReleaseFindings";
import { openRenderCheckpoint } from "./openRenderCheckpoint";
import { publishRenderAttempt } from "./publishRenderAttempt";
import { releaseRenderOutput } from "./releaseRenderOutput";
import { reserveRenderOutput } from "./reserveRenderOutput";
import { writeRenderReportJson } from "./writeRenderReportJson";

/**
 * Renders one subject and publishes an approved film beside its shared report.
 * Every measurable audit runs on the drawn frames or the exact staged encoded
 * bytes. The decoded audio's integrated loudness and true peak, measured by the
 * production render's BS.1770-5 meter, must meet the targets the sound-list mix
 * applied or, for a supplied soundtrack, the declared loudness intent, and a
 * phoneme-driven line whose lip-sync lag, measured against the mouth the
 * subject read on each drawn frame, fails the report's verdict blocks. The
 * encoded file must also carry its declared picture profile and, with a
 * soundtrack, the AAC profile, or no audio track without one
 * (`auditDeliveryProfile`); a mismatch blocks like a blocking audit
 * finding and the report's `profile` records each field with its expected and
 * observed values. A blocked attempt replaces the report and preserves the
 * former film; its own encoded file is kept beside them as `film.blocked.mp4`
 * (`film.blocked.mov` for a layer), named by the report's `candidate`, so the
 * refused cut can be watched, and a later published or failed attempt removes
 * it. A failed encode still reports the frames and scene inspection already
 * drawn. If the approved film or its report cannot be installed, the
 * former film is put back, so the film and report on disk always come from the
 * same attempt.
 *
 * With `passes`, every frame is also drawn in those guide passes and written
 * under `<out>/controls/` with `record.json`, whose `filmSha256` is the
 * report's `source.sha256`; the folder is staged and installed in the same
 * publish step as the film, so a blocked or failed attempt keeps the former
 * `controls/` with the former film.
 *
 * With `background` `transparent`, the beauty pass is drawn over a transparent
 * background and its straight-alpha PNG files are wrapped unencoded into
 * `film.mov` in `media/automovie/<film>/transparent` by default, so a layer
 * attempt never replaces the film's report. The layer carries no audio: the
 * film's required soundtrack is not expected, none is passed to the wrap and
 * the report's `layer` says so. The black check, which reads a transparent
 * frame as black, does not block; the profile check is replaced by
 * `auditAlphaSamples`, which requires one sample per drawn frame with
 * the frame file's bytes.
 */
export async function renderVideoImplementation(
  props: AutoMovieCliRender.IRenderVideoInput,
  run: AutoMovieCliRender.RunFfmpeg = runFfmpeg,
): Promise<AutoMovieCliRender.IRenderVideoResult> {
  const started: number = performance.now();
  const progress: IRenderProgress = {
    requested: null,
    acknowledged: null,
    frameCount: null,
    elapsedMilliseconds: 0,
  };
  let accepting: boolean = true;
  let frame: number | undefined;
  function observe(activity: IAutoMovieRenderDrawActivity): void {
    if (!accepting) return;
    if (activity.frame !== undefined) frame = activity.frame;
    if (activity.frameCount !== undefined)
      progress.frameCount = activity.frameCount;
    const receipt: IAutoMovieRenderDrawActivity =
      activity.stage === "draw-pass" && frame !== undefined
        ? { ...activity, frame }
        : activity;
    if (receipt.type === "requested") progress.requested = receipt;
    else progress.acknowledged = receipt;
    props.observe?.(receipt);
  }
  let operationStarted: number = started;
  function request(stage: IAutoMovieRenderDrawActivity["stage"]): void {
    operationStarted = performance.now();
    observe({ type: "requested", stage });
  }
  function acknowledge(stage: IAutoMovieRenderDrawActivity["stage"]): void {
    return observe({
      type: "acknowledged",
      stage,
      elapsedMilliseconds: performance.now() - operationStarted,
    });
  }

  const jobs: number = props.jobs ?? 1;
  if (!Number.isSafeInteger(jobs) || jobs < 1)
    throw new Error(`Render jobs "${jobs}" must be a positive integer`);
  let session: AutoMovieCliRender.IRenderVideoSession | undefined;
  const workers: AutoMovieCliRender.IRenderVideoSession[] = [];
  let mountFailure: unknown;
  let checkpoint: Awaited<ReturnType<typeof openRenderCheckpoint>> | undefined;
  function open(): Promise<AutoMovieCliRender.IRenderVideoSession> {
    return props.host.session({
      subject: props.subject,
      props: props.props,
      observe,
    });
  }
  request("mount");
  try {
    if (props.checkpoint !== undefined)
      checkpoint = await openRenderCheckpoint(
        props,
        props.checkpoint,
        SPEC,
        open,
      );
    session = checkpoint?.session ?? (await open());
    acknowledge("mount");
  } catch (cause) {
    accepting = false;
    mountFailure = cause;
    const opened: AutoMovieCliRender.IRenderVideoSession | undefined = session;
    session = undefined;
    if (opened !== undefined)
      await opened.close().catch((closeFailure: unknown): void => {
        mountFailure = new AggregateError(
          [cause, closeFailure],
          "Draw session failed while reporting its mount",
        );
      });
  }
  const name: string | null = session?.subject.name ?? props.subject;
  const intent: IAutoMovieCaptureSubject["delivery"] =
    session?.subject.delivery;
  // A failed mount reports beside the output only when that folder is known:
  // given, or named by a requested subject name that is one path segment.
  if (
    session === undefined &&
    props.out === undefined &&
    (name === null ||
      name === "" ||
      name === "." ||
      name === ".." ||
      /[\\/:]/u.test(name))
  )
    throw mountFailure;

  // A transparent layer has its own folder, so its attempts never replace the
  // report of the film in `videos/`.
  const transparent: boolean = props.background === "transparent";
  const file: "film.mp4" | "film.mov" = transparent ? "film.mov" : "film.mp4";
  const refused: "film.blocked.mp4" | "film.blocked.mov" = transparent
    ? "film.blocked.mov"
    : "film.blocked.mp4";
  let folder: string;
  if (props.out !== undefined) folder = props.out;
  else if (name !== null)
    folder = path.join(
      "media",
      "automovie",
      name,
      transparent ? "transparent" : "videos",
    );
  // Only a mounted session or a requested name supplies a default folder.
  else throw mountFailure;
  const out: string = path.resolve(props.root, folder);
  const video: string = path.join(out, file);
  const blockedVideo: string = path.join(out, refused);
  const report: string = path.join(out, "render-report.json");
  const reservation: string = path.join(out, ".render-publish");
  let reservationTicket: string | undefined;
  let staging: string | undefined;
  let scratch: string | undefined;
  try {
    await fs.mkdir(out, { recursive: true });
    staging = await fs.mkdtemp(path.join(out, ".render-"));
    reservationTicket = await reserveRenderOutput(
      staging,
      reservation,
      out,
    );
    const candidate = path.join(staging, file);
    const pendingReport = path.join(staging, "render-report.json");
    const attempt: IDeliveryReport = {
      subject: name,
      revision: readProductionRevision(props.root),
      backend: session?.backend ?? "unavailable",
      status: "failed",
      progress,
      ...(checkpoint === undefined ? {} : { checkpoint: checkpoint.receipt }),
      video: null,
      candidate: null,
      args: [],
      frames: [],
      diagnostics: null,
      sound: null,
      delivery: null,
      profile: null,
      source: null,
      ...(transparent
        ? {
            layer: {
              background: "transparent" as const,
              audio: "none" as const,
            },
          }
        : {}),
    };
    async function writeReport(): Promise<void> {
      progress.elapsedMilliseconds = performance.now() - started;
      await writeRenderReportJson(pendingReport, attempt);
    }
    let phase: string = "mount";
    const soundtrack: string | null = transparent
      ? null
      : (intent?.audio?.path ?? null);
    try {
      if (session === undefined) throw mountFailure;
      phase = "draw";
      request("prepare-render");
      const frameRoot = path.join(props.root, ".cache", "render");
      await fs.mkdir(frameRoot, { recursive: true });
      scratch = await fs.mkdtemp(path.join(frameRoot, "frames-"));

      // Control frames are staged beside the film and published with it,
      // inside the output folder whose publish lock this attempt holds.
      const controls =
        (props.passes ?? []).length === 0
          ? null
          : {
              staged: path.join(staging, "controls"),
              installed: path.join(out, "controls"),
            };
      if (controls !== null) await fs.mkdir(controls.staged);
      if (checkpoint === undefined && jobs > 1) {
        const extraCount: number = jobs - 1;
        await Promise.all(
          Array.from(
            { length: extraCount },
            async (): Promise<void> => {
              const worker: AutoMovieCliRender.IRenderVideoSession =
                await open();
              workers.push(worker);
            },
          ),
        );
      }
      const result =
        await props.host.render.AutoMovieRenderVideo.renderDrawnVideo({
          session,
          ...(workers.length === 0 ? {} : { workers }),
          spec: SPEC,
          frameDir: scratch.split(path.sep).join("/"),
          outputPath: candidate,
          ...(transparent ? { background: "transparent" as const } : {}),
          ...(controls === null
            ? {}
            : {
                controls: {
                  passes: props.passes ?? [],
                  frameDir: controls.staged.split(path.sep).join("/"),
                },
              }),
          audio:
            soundtrack === null ? null : path.resolve(props.root, soundtrack),
          write: (file, data) => fs.writeFile(file, data),
          read: async (file) => fs.readFile(path.resolve(props.root, file)),
          observe,
          frameWritten: ({ index, seconds, hash }): void => {
            attempt.frames.push({ index, seconds, hash });
          },
          incompleteAudit: (audit): void => {
            attempt.diagnostics = audit;
          },
          encode: async (args, drawn) => {
            attempt.args = args;
            // The soundtrack lives in the frame scratch, which is released, so
            // the report names it by file name beside its digest.
            attempt.sound =
              drawn.sound === undefined
                ? null
                : {
                    ...drawn.sound,
                    file: path.posix.basename(drawn.sound.file),
                  };
            attempt.frames = drawn.frames.map(({ index, seconds, hash }) => ({
              index,
              seconds,
              hash,
            }));
            attempt.diagnostics = drawn.diagnostics ?? null;
            if (drawn.cut !== undefined) attempt.cut = drawn.cut;
            phase = "encode";
            request("encode");
            await run(props.ffmpeg, args);
            acknowledge("encode");
          },
        });

      phase = "audit";
      request("audit");
      const hash = createHash("sha256");
      for await (const chunk of createReadStream(candidate)) hash.update(chunk);
      attempt.source = {
        file: path.relative(out, candidate).split(path.sep).join("/"),
        sha256: hash.digest("hex"),
      };
      // The decoded audio meets the targets the mix applied (the production's
      // own or EBU R 128), or the production's own for a supplied soundtrack.
      const loudness =
        attempt.sound?.loudness.intent ?? intent?.loudness ?? undefined;
      const expected = {
        frameCount: result.frames.length,
        frameRate: result.frameRate,
        audioRequired: transparent ? false : (intent?.audio?.required ?? false),
        contentRequired: intent !== undefined,
        ...(intent?.allowances === undefined
          ? {}
          : { allowances: intent.allowances }),
        ...(loudness === undefined ? {} : { loudness }),
      };
      const thresholds = intent?.thresholds ?? THRESHOLDS;
      const createLoudnessMeter =
        props.host.render.createAutoMovieLoudnessMeter ??
        AutoMovieEngineSound.createLoudnessMeter;
      // Decode the staged delivery and its drawn/soundtrack reference in
      // parallel: both read immutable inputs before the frame scratch is
      // released.
      const [streams, reference]: [
        Awaited<ReturnType<typeof decodeDelivery>>,
        Awaited<ReturnType<typeof runDeliveryReferenceDecode>>,
      ] = await Promise.all([
        decodeDelivery(
          props.ffmpeg,
          candidate,
          expected,
          thresholds,
          run,
          createLoudnessMeter,
        ),
        runDeliveryReferenceDecode(
          props.ffmpeg,
          attempt.args,
          expected,
          thresholds,
          run,
        ),
      ]);
      attempt.delivery = props.host.render.AutoMovieRenderDelivery.auditContent(
        {
          source: attempt.source,
          expected,
          thresholds,
          streams,
          reference,
        },
      );

      // The file must carry the picture and sound profiles its types declare;
      // the encoder muxed a soundtrack exactly when it had a second input.
      // A transparent layer instead holds each drawn PNG file as one sample.
      attempt.profile = transparent
        ? await auditAlphaSamples({
            path: candidate,
            frames: result.frames.map(({ file }) => file),
          })
        : await auditDeliveryProfile({
            render: props.host.render,
            path: candidate,
            width: session.subject.width,
            height: session.subject.height,
            frameRate: result.frameRate,
            audio:
              attempt.args.indexOf("-i", attempt.args.indexOf("-i") + 2) >= 0,
          });

      const failures = [
        ...listReleaseFindings(
          props.host.render.AutoMovieRenderDelivery,
          attempt.diagnostics,
          attempt.delivery.findings,
          transparent ? ["black"] : [],
        ),
        ...attempt.profile.map(
          (finding: IDeliveryProfileFinding): string =>
            `unsupported-${finding.media}-profile.${finding.field}: expected ${finding.expected}, observed ${finding.observed}`,
        ),
        // A phoneme-driven line whose sound and mouth part by more than the
        // detectability window blocks; unmeasured and inconclusive lines are
        // only reported.
        ...(attempt.sound?.lipSync ?? []).flatMap(
          (entry: IAutoMovieDialogueLipSync): string[] =>
            entry.status === "measured" && entry.verdict === "fail"
              ? [
                  `lip-sync ${entry.line}: the sound is ${entry.lagMilliseconds.toFixed(1)} ms after the mouth, outside -45 to +125 ms`,
                ]
              : [],
        ),
      ];
      acknowledge("audit");
      if (failures.length > 0) {
        attempt.status = "blocked";
        throw new Error(failures.join(" | "));
      }

      phase = "publish";
      request("publish");
      attempt.status = "published";
      attempt.video = file;
      await writeReport();
      if (controls !== null)
        await writeControlRecord(controls.staged, {
          film: session.subject.name,
          revision: attempt.revision,
          backend: attempt.backend,
          clock: {
            frameRate: result.frameRate,
            frameCount: result.frames.length,
            width: session.subject.width,
            height: session.subject.height,
          },
          filmSha256: attempt.source.sha256,
          channels: result.controls ?? [],
        });
      await publishRenderAttempt({
        candidate,
        video,
        pendingReport,
        report,
        previous: path.join(staging, "previous-" + file),
        ...(controls === null
          ? {}
          : {
              controls: {
                candidate: controls.staged,
                installed: controls.installed,
                previous: path.join(staging, "previous-controls"),
              },
            }),
      });
      // The new report no longer names an earlier refused cut.
      await fs.rm(blockedVideo, { force: true });
      return {
        video,
        report,
        frames: result.frames.length,
        controls: controls === null ? null : controls.installed,
        backend: session.backend,
      };
    } catch (cause) {
      accepting = false;
      attempt.video = null;
      if (attempt.status !== "blocked") attempt.status = "failed";
      const message = cause instanceof Error ? cause.message : String(cause);
      attempt.failure = { phase, message };
      // A blocked attempt keeps its encoded file for review in place of an
      // earlier refused cut, and any other outcome leaves none, since its
      // report names none. The earlier refused cut waits in staging, so a
      // report that cannot be installed puts it back with the earlier report.
      const formerRefused: string = path.join(staging, "previous-" + refused);
      const keptFormer: boolean = await move(blockedVideo, formerRefused);
      let installedRefused: boolean = false;
      try {
        if (attempt.status === "blocked" && attempt.source !== null)
          installedRefused = await move(candidate, blockedVideo);
        if (installedRefused) attempt.candidate = refused;
        await writeReport();
        await fs.rename(pendingReport, report);
      } catch (reportFailure) {
        if (installedRefused) await fs.rm(blockedVideo, { force: true });
        if (keptFormer) await fs.rename(formerRefused, blockedVideo);
        throw new AggregateError(
          [cause, reportFailure],
          "Render failed and could not publish " + report + ": " + message,
        );
      }
      throw new Error(
        "Render " + attempt.status + ": " + message + "\n" + report,
        { cause },
      );
    }
  } finally {
    await Promise.all([
      ...(session === undefined ? [] : [session.close()]),
      ...workers.map(
        (worker: AutoMovieCliRender.IRenderVideoSession): Promise<void> =>
          worker.close(),
      ),
      ...(staging === undefined ? [] : [fs.rm(staging, { recursive: true })]),
      ...(scratch === undefined ? [] : [fs.rm(scratch, { recursive: true })]),
      ...(reservationTicket === undefined
        ? []
        : [
            releaseRenderOutput(
              reservation,
              reservationTicket,
            ),
          ]),
    ]);
  }
}

/**
 * Move a file when it exists: true when moved, false when there was none.
 */
async function move(from: string, to: string): Promise<boolean> {
  try {
    await fs.rename(from, to);
    return true;
  } catch (error) {
    if (readErrorCode(error) !== "ENOENT") throw error;
    return false;
  }
}

/**
 * Scene and encoded evidence from a single release attempt on the output
 * directory.
 */
interface IDeliveryReport {
  /**
   * The rendered subject's name.
   */
  subject: string | null;

  /**
   * The production's source revision, as `readRevisionImplementation` reads it.
   */
  revision: ReturnType<typeof readProductionRevision>;

  /**
   * The draw session's backend.
   */
  backend: string;

  /**
   * `published` when the film beside the report is this attempt's, `blocked`
   * when an audit refused it, `failed` when a phase threw.
   */
  status: "published" | "blocked" | "failed";

  /** Latest requests and acknowledgments observed by the host. */
  progress: IRenderProgress;

  /** Verified saved source frames visited during this attempt. */
  checkpoint?: Awaited<ReturnType<typeof openRenderCheckpoint>>["receipt"];

  /**
   * The file this attempt published beside the report; null unless published.
   */
  video: "film.mp4" | "film.mov" | null;

  /**
   * The refused cut an audit blocked, kept beside the report for review and
   * never delivered: its bytes are `source.sha256`. Null unless `status` is
   * `blocked` after the encode.
   */
  candidate: "film.blocked.mp4" | "film.blocked.mov" | null;

  /**
   * Present for a transparent render: its `film.mov` is a layer with straight
   * alpha and writes no audio track, because the film it is composited into
   * keeps the soundtrack.
   */
  layer?: IDeliveryReportLayer;

  /**
   * The FFmpeg arguments of the encode; empty until drawing finished.
   */
  args: readonly string[];

  /**
   * Each drawn frame's index, film second and pixel hash.
   */
  frames: Pick<
    IAutoMovieDrawnVideoResult["frames"][number],
    "index" | "seconds" | "hash"
  >[];

  /**
   * Available scene inspection, including incomplete coverage on draw failure.
   */
  diagnostics: IAutoMovieDrawnVideoResult["diagnostics"] | null;

  /**
   * The soundtrack mixed from the subject's sound list: its digest, each line's
   * PCM digest and the master's measurements.
   */
  sound: IAutoMovieDrawnVideoResult["sound"] | null;
  /**
   * The film's cut, one row per sequence entry with the output frames it is
   * live in; absent when the subject supplied no cut. It describes the
   * `film.mp4` beside this report only when `status` is `published` and
   * `source.sha256` is that file's digest.
   */
  cut?: IAutoMovieDrawnVideoResult["cut"];

  /**
   * The content audit of the decoded file against the drawn frames and the
   * encoded soundtrack; null until the audit ran.
   */
  delivery: IAutoMovieDeliveryContentAudit.IResult | null;

  /**
   * How the encoded file differs from its video and audio profiles; empty when
   * it conforms, null when not checked.
   */
  profile: IDeliveryProfileFinding[] | null;

  /**
   * The staged encoded file and its SHA-256; null until the audit ran.
   */
  source: IAutoMovieDeliveryContentAudit.ISource | null;

  /**
   * The phase that blocked or failed and its message; absent when published.
   */
  failure?: IDeliveryReportFailure;
}

interface IDeliveryReportLayer {
  background: "transparent";
  audio: "none";
}

interface IDeliveryReportFailure {
  phase: string;
  message: string;
}

interface IRenderProgress {
  requested: IAutoMovieRenderDrawActivity.IRequested | null;
  acknowledged: IAutoMovieRenderDrawActivity.IAcknowledged | null;
  frameCount: number | null;
  elapsedMilliseconds: number;
}

/**
 * Delivery encoding uses the drawn subject's own clock and raster.
 */
const SPEC: IAutoMovieRenderDrawnVideoProps["spec"] = {
  target: "production",
  toneMapping: "none",
  codec: "h264",
  pixelFormat: "yuv420p",
  crf: 18,
};

/**
 * Defaults measure long enough intervals to distinguish them from a transient
 * frame or sample.
 */
const THRESHOLDS: IAutoMovieDeliveryContentAudit.IThresholds = {
  black: {
    minimumDuration: { ticks: 1, timeBase: [1, 5] },
    minimumPictureRatio: 0.98,
    maximumPixelThreshold: 0.1,
  },
  frozen: {
    minimumDuration: { ticks: 1, timeBase: [1, 2] },
    maximumMeanDifference: 0.001,
  },
  silence: {
    minimumDuration: { ticks: 1, timeBase: [1, 2] },
    maximumAmplitude: 0.001,
  },
};

/**
 * Writes a control folder's `record.json`, the file a generation request names
 * and a manifest digests.
 */
async function writeControlRecord(
  folder: string,
  record: IAutoMovieControlRecord,
): Promise<void> {
  await writeRenderReportJson(path.join(folder, "record.json"), record);
}
