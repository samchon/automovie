import { AutoMovieFilmLipSync, AutoMovieFilmSound } from "@automovie/film";
import type {
  IAutoMovieCaptureSubject,
  IAutoMovieControlRecord,
  IAutoMovieDeliveryContentAudit,
  IAutoMovieDeliveryDecodeError,
  IAutoMovieDeliveryFormat,
  IAutoMovieDialogueLipSync,
  IAutoMovieDrawnVideoResult,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieResult,
  IAutoMovieVideoEncodingError,
  IAutoMovieVideoSoundTrack,
} from "@automovie/interface";
import type {
  IAutoMovieRenderDrawActivity,
  IAutoMovieRenderDrawnVideoProps,
} from "@automovie/render";
import * as fs from "node:fs/promises";
import * as path from "node:path";

import type { AutoMovieHostFfmpeg } from "../../ffmpeg/AutoMovieHostFfmpeg";
import type { AutoMovieHostRender } from "../../render/AutoMovieHostRender";
import { DELIVERY_THRESHOLDS } from "../delivery/DELIVERY_THRESHOLDS";
import type { DeliveryLoudnessMeter } from "../delivery/DeliveryLoudnessMeter";
import type { IDeliveryProfileFinding } from "../delivery/IDeliveryProfileFinding";
import type { IDeliverySoundFormat } from "../delivery/IDeliverySoundFormat";
import type { IDeliveryVideoLog } from "../delivery/IDeliveryVideoLog";
import { auditDeliveryFormat } from "../delivery/auditDeliveryFormat";
import { auditDeliveryProfile } from "../delivery/auditDeliveryProfile";
import { createDeliveryVideoLog } from "../delivery/createDeliveryVideoLog";
import { decodeDelivery } from "../delivery/decodeDelivery";
import type { IMp4File } from "../delivery/mp4/IMp4File";
import { prepareMp4File } from "../delivery/mp4/prepareMp4File";
import { planDeliveryRawPipeDecode } from "../delivery/planDeliveryRawPipeDecode";
import { readDeliverySoundFormat } from "../delivery/readDeliverySoundFormat";
import { runDeliverySourceAudioDecode } from "../delivery/runDeliverySourceAudioDecode";
import { FFMPEG_LOG_OPTIONS } from "../ffmpeg/FFMPEG_LOG_OPTIONS";
import type { IFfmpegPipe } from "../ffmpeg/IFfmpegPipe";
import { findFfmpegLog } from "../ffmpeg/findFfmpegLog";
import { openFfmpegPipe } from "../ffmpeg/openFfmpegPipe";
import { runFfmpeg } from "../ffmpeg/runFfmpeg";
import { hashBytes } from "../file/hashBytes";
import { hashFile } from "../file/hashFile";
import { readErrorCode } from "../file/readErrorCode";
import type { IFrameBufferSlot } from "../page/IFrameBufferSlot";
import { PRODUCTION_FILES } from "../production/layout/PRODUCTION_FILES";
import { readProductionLayout } from "../production/layout/readProductionLayout";
import { readProductionRevision } from "../production/readProductionRevision";
import { DELIVERY_PROFILES } from "./DELIVERY_PROFILES";
import type { IOpenRenderCheckpointResult } from "./IOpenRenderCheckpointResult";
import type { IRenderReport } from "./IRenderReport";
import { RENDER_REPORT_FORMAT } from "./RENDER_REPORT_FORMAT";
import { auditAlphaSamples } from "./auditAlphaSamples";
import { digestAlphaFile } from "./digestAlphaFile";
import { listReleaseFindings } from "./listReleaseFindings";
import { openRenderCheckpoint } from "./openRenderCheckpoint";
import { publishRenderAttempt } from "./publishRenderAttempt";
import { releaseRenderOutput } from "./releaseRenderOutput";
import { reserveRenderOutput } from "./reserveRenderOutput";
import { writeRenderReportJson } from "./writeRenderReportJson";

/**
 * Renders one subject and publishes its film beside the report. Whatever its
 * audits find, the encoded film is published: each finding is a warning of the
 * result and an entry of the report's `findings`.
 *
 * Every measurable audit runs on the drawn frames or the exact staged encoded
 * bytes. The decoded audio's integrated loudness and true peak, measured by the
 * production render's BS.1770-5 meter, are compared with the targets the
 * sound-list mix applied or, for a supplied soundtrack, the declared loudness
 * intent, and the lip-sync lag of a phoneme-driven line with the mouth the
 * subject read on each drawn frame. The encoded file is compared with its
 * declared picture profile and, with a soundtrack, the AAC profile, or no audio
 * track without one (`auditDeliveryProfile`), or with what its stated delivery
 * format orders (`auditDeliveryFormat`). The report's `profile` records each
 * field that differs. An audit that cannot finish is a finding too.
 *
 * An attempt that encodes no film keeps the former one, and its report has the
 * frames and scene inspection already drawn. If publication fails, the host
 * restores the prior delivery or reports where its originals remain.
 *
 * With `passes`, every frame is also drawn in those guide passes and written
 * under `<out>/controls/` with `record.json`, with the forward optical flow
 * to the next frame when `flow` is set, whose `filmSha256` is the
 * report's `source.sha256`; the folder is staged and installed in the same
 * publish step as the film.
 *
 * The delivery names the file, its folder, its encoding and the content checks
 * that it reports. Each delivery has its own folder by default, so its attempts
 * never replace the report of another. A transparent delivery draws the beauty
 * pass over a transparent background and wraps its straight-alpha PNG frames
 * unencoded. It carries no audio: the film's required soundtrack is not
 * expected, none is passed to the wrap and the report's `layer` says so. Its
 * profile check is replaced by
 * `auditAlphaSamples`, which looks for one sample per drawn frame matching each
 * frame's PNG bytes.
 */
export async function renderVideoImplementation(
  props: AutoMovieHostRender.IRenderVideoInput,
  run: AutoMovieHostFfmpeg.IRun = runFfmpeg,
  slot?: IFrameBufferSlot,
): Promise<
  IAutoMovieResult<
    AutoMovieHostRender.IRenderVideoResult,
    IAutoMovieVideoEncodingError | IAutoMovieDeliveryDecodeError,
    AutoMovieHostRender.IRenderFailureOutput | null
  >
> {
  const started: number = performance.now();
  const delivery: AutoMovieHostRender.IDeliveryProfile =
    props.delivery ??
    (props.background === "transparent"
      ? DELIVERY_PROFILES.layer
      : DELIVERY_PROFILES.film);
  const progress: IRenderReport.IProgress = {
    requested: null,
    acknowledged: null,
    frameCount: null,
    elapsedMilliseconds: 0,
  };
  let accepting: boolean = true;
  // Frames are asked for ahead of the one written, so several requests wait
  // at once; the report names the oldest, which a stopped attempt was blocked
  // on, and a pass takes the frame whose film second it draws.
  const waiting: IAutoMovieRenderDrawActivity.IRequested[] = [];
  const frameAtSecond: Map<number, number> = new Map();
  let latest: IAutoMovieRenderDrawActivity.IRequested | null = null;
  function observe(activity: IAutoMovieRenderDrawActivity): void {
    if (!accepting) return;
    if (activity.frameCount !== undefined)
      progress.frameCount = activity.frameCount;
    if (
      activity.stage === "draw-frame" &&
      activity.frame !== undefined &&
      activity.seconds !== undefined
    )
      frameAtSecond.set(activity.seconds, activity.frame);
    const frame: number | undefined =
      (activity.stage === "draw-pass" || activity.stage === "draw-flow") &&
      activity.seconds !== undefined
        ? frameAtSecond.get(activity.seconds)
        : undefined;
    const receipt: IAutoMovieRenderDrawActivity =
      frame === undefined ? activity : { ...activity, frame };
    if (receipt.type === "requested") {
      waiting.push(receipt);
      latest = receipt;
    } else {
      const index: number = waiting.findIndex(
        (request: IAutoMovieRenderDrawActivity.IRequested): boolean =>
          request.stage === receipt.stage &&
          request.frame === receipt.frame &&
          request.seconds === receipt.seconds &&
          request.pass === receipt.pass,
      );
      if (index !== -1) waiting.splice(index, 1);
      progress.acknowledged = receipt;
    }
    progress.requested = waiting[0] ?? latest;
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

  let session: AutoMovieHostRender.IRenderVideoSession | undefined;
  let mountFailure: unknown;
  let checkpoint: IOpenRenderCheckpointResult | undefined;
  function open(): Promise<AutoMovieHostRender.IRenderVideoSession> {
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
        { ...props, background: delivery.background },
        props.checkpoint,
        delivery.encoding,
        open,
      );
    session = checkpoint?.session ?? (await open());
    acknowledge("mount");
  } catch (cause) {
    accepting = false;
    mountFailure = cause;
    const opened: AutoMovieHostRender.IRenderVideoSession | undefined = session;
    session = undefined;
    if (opened !== undefined)
      await opened.close().catch((closeFailure: unknown): void => {
        mountFailure = new AggregateError(
          [cause, closeFailure],
          "Draw session failed while reporting its mount",
          { cause },
        );
      });
  }
  const name: string | null = session?.subject.name ?? props.subject;
  const intent: IAutoMovieCaptureSubject["delivery"] =
    session?.subject.delivery;
  const transparent: boolean = delivery.background === "transparent";
  const format: IAutoMovieDeliveryFormat | undefined = transparent
    ? undefined
    : delivery.encoding.delivery;
  const silent: boolean =
    transparent || delivery.audio === "none" || format?.audio === null;
  const file: string = PRODUCTION_FILES.film + delivery.suffix;
  let folder: string;
  try {
    folder =
      props.out ??
      readProductionLayout(props.root).film(
        name ?? "",
        delivery.folder,
      );
  } catch (cause) {
    // Without a folder there is no report: the subject did not mount and no
    // name was requested, or its name cannot be a folder.
    const errors: IAutoMovieVideoEncodingError[] = [
      session === undefined
        ? renderDeliveryFailure("mount", mountFailure)
        : renderDeliveryFailure("reserve", cause),
    ];
    await session?.close().catch((closeFailure: unknown): void => {
      errors.push({
        ...renderDeliveryFailure("session.close", closeFailure),
        kind: "cleanup",
      });
    });
    return { success: false, value: null, errors };
  }
  const out: string = path.resolve(props.root, folder);
  const video: string = path.join(out, file);
  // Left by a version whose audits kept a film from being published.
  const blockedVideo: string = path.join(
    out,
    PRODUCTION_FILES.film + ".blocked" + delivery.suffix,
  );
  const report: string = path.join(out, PRODUCTION_FILES.report);
  const failedReport: string = path.join(
    out,
    PRODUCTION_FILES.report.replace(/\.json$/u, ".failed.json"),
  );
  const reservation: string = path.join(out, ".render-publish");
  let reservationTicket: string | undefined;
  let staging: string | undefined;
  const retained: string[] = [];
  let scratch: string | undefined;
  let phase: string = "reserve";
  let priorFindings: readonly (
    | IAutoMovieVideoEncodingError
    | IAutoMovieDeliveryDecodeError
  )[] = [];
  let drawWarnings:
    | readonly (IAutoMovieVideoEncodingError | IAutoMovieDeliveryDecodeError)[]
    | undefined;
  async function renderAttempt(): Promise<
    IAutoMovieResult<
      AutoMovieHostRender.IRenderVideoResult,
      IAutoMovieVideoEncodingError | IAutoMovieDeliveryDecodeError,
      AutoMovieHostRender.IRenderFailureOutput | null
    >
  > {
    await fs.mkdir(out, { recursive: true });
    staging = await fs.mkdtemp(path.join(out, ".render-"));
    reservationTicket = await reserveRenderOutput(staging, reservation, out);
    const candidate: string = path.join(staging, file);
    const pendingReport: string = path.join(staging, PRODUCTION_FILES.report);
    const attempt: IRenderReport = {
      format: RENDER_REPORT_FORMAT,
      subject: name,
      revision: readProductionRevision(props.root),
      backend: session?.backend ?? "unavailable",
      status: "failed",
      progress,
      ...(checkpoint === undefined ? {} : { checkpoint: checkpoint.receipt }),
      output: file,
      video: null,
      args: [],
      frames: [],
      diagnostics: null,
      sound: null,
      delivery: null,
      profile: null,
      findings: [],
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
    /** Report an attempt that encoded no film, and keep the former one. */
    async function recordFailure(
      failure: IRenderReport.IFailure,
      cause: unknown,
    ): Promise<AutoMovieHostRender.IRenderFailureOutput> {
      priorFindings = failure.findings ?? [];
      phase = "report";
      accepting = false;
      attempt.video = null;
      attempt.status = "failed";
      const log: string | undefined = findFfmpegLog(cause);
      attempt.failure = {
        ...failure,
        ...(log === undefined ? {} : { log }),
        ...(failure.findings === undefined
          ? {}
          : {
              findings: failure.findings.map(
                (
                  finding:
                    | IAutoMovieVideoEncodingError
                    | IAutoMovieDeliveryDecodeError,
                ):
                  | IAutoMovieVideoEncodingError
                  | IAutoMovieDeliveryDecodeError =>
                  // JSON keeps nothing of an Error, so the report names its
                  // reason in its place.
                  finding.value instanceof Error
                    ? { ...finding, value: finding.reason }
                    : finding,
              ),
            }),
      };
      let targetReport: string = report;
      try {
        await writeReport();
        // The prior film may still be in recovery, even on a later retry.
        if (await hasReport(report)) targetReport = failedReport;
        await fs.rename(pendingReport, targetReport);
        return { report: targetReport };
      } catch (reportFailure) {
        throw new AggregateError(
          [cause, reportFailure],
          `Render failed and could not publish ${targetReport}. ${String(reportFailure)}\n${failure.message}`,
          { cause },
        );
      }
    }
    phase = "mount";
    let recordingRefusal: boolean = false;
    const declaredSound: string | null = silent
      ? null
      : (intent?.audio?.path ?? null);
    const suppliedSound: string | null =
      declaredSound === null ? null : path.resolve(props.root, declaredSound);
    try {
      if (session === undefined) throw mountFailure;
      phase = "draw";
      request("prepare-render");
      const frameRoot: string = readProductionLayout(props.root).frames;
      await fs.mkdir(frameRoot, { recursive: true });
      scratch = await fs.mkdtemp(path.join(frameRoot, "frames-"));

      // Control frames are staged beside the film and published with it,
      // inside the output folder whose publish lock this attempt holds.
      const controls: IStagedControls | null =
        (props.passes ?? []).length === 0
          ? null
          : {
              staged: path.join(staging, PRODUCTION_FILES.controls),
              installed: path.join(out, PRODUCTION_FILES.controls),
            };
      if (controls !== null) await fs.mkdir(controls.staged);

      const thresholds: IAutoMovieDeliveryContentAudit.IThresholds =
        intent?.thresholds ?? DELIVERY_THRESHOLDS;
      let written: Uint8Array | undefined;
      let streamed: IStreamedDelivery | undefined;

      function recordDrawnBeforeEncode(
        args: readonly string[],
        drawn: Pick<
          IAutoMovieDrawnVideoResult,
          "frames" | "diagnostics" | "sound" | "cut" | "controls"
        >,
      ): void {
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
        attempt.frames = drawn.frames.map(
          ({
            index,
            seconds,
            hash,
          }: IAutoMovieDrawnVideoResult["frames"][number]): Pick<
            IAutoMovieDrawnVideoResult["frames"][number],
            "index" | "seconds" | "hash"
          > => ({
            index,
            seconds,
            hash,
          }),
        );
        attempt.diagnostics = drawn.diagnostics ?? null;
        if (drawn.cut !== undefined) attempt.cut = drawn.cut;
      }

      const streamEncode: IAutoMovieRenderDrawnVideoProps.IStreamEncoder = {
        begin: async (
          args: readonly string[],
          format: IAutoMovieRenderDrawnVideoProps.IStreamFormat,
        ): Promise<IAutoMovieRenderDrawnVideoProps.IStreamEncoderSession> => {
          const encoder: IFfmpegPipe = openFfmpegPipe(
            props.ffmpeg,
            [...FFMPEG_LOG_OPTIONS, ...args],
            undefined,
            run,
          );
          const referenceLog: IDeliveryVideoLog = createDeliveryVideoLog();
          const inputEnd: number = args.indexOf("-i");
          let deepInput: boolean = false;
          for (
            let i: number = 0;
            i + 1 < (inputEnd === -1 ? args.length : inputEnd);
            ++i
          )
            if (args[i] === "-pix_fmt" && args[i + 1] === "rgba64le") {
              deepInput = true;
              break;
            }
          const referencePipe: IFfmpegPipe = openFfmpegPipe(
            props.ffmpeg,
            planDeliveryRawPipeDecode(
              format.width,
              format.height,
              [format.frameRate.numerator, format.frameRate.denominator],
              thresholds,
              !format.transparent,
              deepInput,
            ),
            referenceLog.push,
            run,
          );
          const alphaDigests: string[] = [];
          let referenceFailure:
            | IAutoMovieResult<IDeliveryVideoLog, IAutoMovieDeliveryDecodeError, null>
            | undefined;

          return {
            writeFrame: async (
              drawnFrame: IAutoMovieRenderDrawnVideoProps.IStreamFrame,
            ): Promise<void> => {
              const encoderBytes: Uint8Array = format.transparent
                ? drawnFrame.png!
                : drawnFrame.rgba;
              if (format.transparent)
                alphaDigests.push(hashBytes(encoderBytes));
              const writeReference: Promise<void> =
                referenceFailure !== undefined
                  ? Promise.resolve()
                  : referencePipe
                      .write(drawnFrame.rgba)
                      .catch(async (error: unknown): Promise<void> => {
                        referenceFailure = refusedReferenceVideo(error);
                        await referencePipe.abort();
                      });
              try {
                await Promise.all([
                  encoder.write(encoderBytes),
                  writeReference,
                ]);
                if (slot !== undefined && referenceFailure === undefined)
                  written = drawnFrame.rgba;
              } catch (encodeError) {
                await referencePipe.abort();
                throw encodeError;
              }
            },
            end: async (
              drawn: Pick<
                IAutoMovieDrawnVideoResult,
                "frames" | "diagnostics" | "sound" | "cut" | "controls"
              >,
            ): Promise<void> => {
              recordDrawnBeforeEncode(args, drawn);
              phase = "encode";
              request("encode");
              const referenceOutcome: Promise<
                IAutoMovieResult<
                  IDeliveryVideoLog,
                  IAutoMovieDeliveryDecodeError,
                  null
                >
              > =
                referenceFailure !== undefined
                  ? Promise.resolve(referenceFailure)
                  : referencePipe
                      .finish()
                      .then(
                        (): IAutoMovieResult<
                          IDeliveryVideoLog,
                          IAutoMovieDeliveryDecodeError,
                          null
                        > => ({
                          success: true,
                          value: referenceLog,
                        }),
                      )
                      .catch(refusedReferenceVideo);
              try {
                await encoder.finish();
              } catch (encodeError) {
                await referencePipe.abort();
                throw encodeError;
              }
              acknowledge("encode");
              streamed = { reference: await referenceOutcome, alphaDigests };
            },
            abort: async (): Promise<void> => {
              await Promise.all([encoder.abort(), referencePipe.abort()]);
            },
          };
        },
      };

      // The scratch and staging folders are ready; the draw observes its own
      // operations.
      acknowledge("prepare-render");
      const drawnResult: IAutoMovieResult<
        IAutoMovieDrawnVideoResult,
        IAutoMovieVideoEncodingError,
        IAutoMovieDrawnVideoResult | null
      > = await props.host.render.AutoMovieRenderVideo.renderDrawnVideo({
        session,
        spec: delivery.encoding,
        frameDir: scratch.split(path.sep).join("/"),
        outputPath: candidate,
        ...(transparent ? { background: "transparent" as const } : {}),
        ...(controls === null
          ? {}
          : {
              controls: {
                passes: props.passes ?? [],
                frameDir: controls.staged.split(path.sep).join("/"),
                ...(props.tracks === undefined ? {} : { tracks: props.tracks }),
                ...(props.pose === undefined ? {} : { pose: props.pose }),
                ...(props.flow === true ? { flow: true } : {}),
              },
            }),
        audio: suppliedSound,
        ...(silent ? { silent } : {}),
        write: (filePath: string, data: Uint8Array): Promise<void> =>
          fs.writeFile(filePath, data),
        read: async (filePath: string): Promise<Uint8Array> =>
          fs.readFile(path.resolve(props.root, filePath)),
        observe,
        frameWritten: ({
          index,
          seconds,
          hash,
        }: IAutoMovieDrawnVideoResult["frames"][number]): void => {
          // Only the owned CLI page supplies a slot. The ordered receipt
          // follows both pipe callbacks and Render's final raster hash.
          if (written !== undefined) slot?.release(written);
          written = undefined;
          attempt.frames.push({ index, seconds, hash });
        },
        incompleteAudit: (
          audit: IAutoMovieInspectionDiagnostics.IAudit,
        ): void => {
          attempt.diagnostics = audit;
        },
        streamEncode,
      });

      const redrawn: readonly IAutoMovieVideoEncodingError[] = (
        checkpoint?.receipt.redrawn ?? []
      ).map(describeRedrawnFile);
      drawWarnings = redrawn.length === 0
        ? drawnResult.warnings
        : [...(drawnResult.warnings ?? []), ...redrawn];
      const film: IAutoMovieDrawnVideoResult | null = drawnResult.value;
      if (!drawnResult.success && (film === null || streamed === undefined)) {
        recordingRefusal = true;
        const value: AutoMovieHostRender.IRenderFailureOutput =
          await recordFailure(
            {
              phase,
              message: drawnResult.errors
                .map(
                  (finding: IAutoMovieVideoEncodingError): string =>
                    finding.reason,
                )
                .join("\n"),
              findings: drawnResult.errors,
            },
            drawnResult.errors,
          );
        return { ...drawnResult, value, warnings: drawWarnings };
      }
      if (film === null || streamed === undefined)
        throw new Error("The render ended without encoding its frames.");
      const result: IAutoMovieDrawnVideoResult = film;
      // A film that is drawn to its end is delivered with what it lacks.
      const lacks: readonly IAutoMovieVideoEncodingError[] = drawnResult.success
        ? []
        : drawnResult.errors;
      if (lacks.length > 0) drawWarnings = [...(drawWarnings ?? []), ...lacks];
      const { reference: referenceVideo, alphaDigests }: IStreamedDelivery =
        streamed;
      const auditRate: IAutoMovieDeliveryContentAudit.Ratio = [
        result.frameRate.numerator,
        result.frameRate.denominator,
      ];
      phase = "audit";
      request("audit");
      const boxes: () => Promise<IMp4File> = prepareMp4File(candidate);
      const alpha: Awaited<ReturnType<typeof digestAlphaFile>> | null =
        transparent ? await digestAlphaFile(candidate, boxes) : null;
      attempt.source = {
        file: path.relative(out, candidate).split(path.sep).join("/"),
        sha256: alpha?.sha256 ?? (await hashFile(candidate)),
      };
      // The film is encoded and is delivered. What its audits find goes with it.
      let unfinished: string | null = null;
      try {
        // The decoded audio meets the targets the mix applied (the production's
        // own or EBU R 128), or the production's own for a supplied soundtrack.
        const loudness:
          | IAutoMovieDeliveryContentAudit.IPropsExpected["loudness"]
          | undefined =
          attempt.sound?.loudness.intent ?? intent?.loudness ?? undefined;
        const expected: IAutoMovieDeliveryContentAudit.IPropsExpected = {
          frameCount: result.frames.length,
          frameRate: auditRate,
          audioRequired: silent ? false : (intent?.audio?.required ?? false),
          sounds: result.audio.map(
            ({
              role,
              language,
            }: IAutoMovieVideoSoundTrack): Pick<
              IAutoMovieVideoSoundTrack,
              "role" | "language"
            > => ({
              ...(role === undefined ? {} : { role }),
              ...(language === undefined ? {} : { language }),
            }),
          ),
          contentRequired: intent !== undefined,
          ...(intent?.allowances === undefined
            ? {}
            : { allowances: intent.allowances }),
          ...(loudness === undefined ? {} : { loudness }),
        };
        const createLoudnessMeter: DeliveryLoudnessMeter =
          props.host.render.createAutoMovieLoudnessMeter ??
          AutoMovieFilmSound.createLoudnessMeter;

        async function decodeReferencePicture(): Promise<IAutoMovieDeliveryContentAudit.IStream> {
          return referenceVideo.success
            ? (await referenceVideo.value.finish(expected)).video
            : {
                success: false,
                type: "uncovered",
                reason: referenceVideo.errors
                  .map(({ reason }) => reason)
                  .join("\n"),
              };
        }
        /**
         * Decode the soundtracks whose delivered track, at the same place of the file, has a
         * silence. The audit reads a source only to tell where a silence comes from.
         */
        async function decodeReferenceSound(
          delivered: readonly IAutoMovieDeliveryContentAudit.IStream[],
        ): Promise<IAutoMovieDeliveryContentAudit.IStream[]> {
          const asked: readonly boolean[] = result.audio.map((_track, place): boolean => {
            const stream: IAutoMovieDeliveryContentAudit.IStream | undefined = delivered[place];
            return stream?.success === true && stream.observations.length > 0;
          });
          const soundFormat: IDeliverySoundFormat | null =
            !asked.includes(true)
              ? null
              : (format?.audio ??
                (await readDeliverySoundFormat(
                  boxes,
                  props.host.render.AutoMovieRenderMp4SrgbColour,
                )));
          return Promise.all(
            result.audio.map(
              async (
                { source }: IAutoMovieVideoSoundTrack,
                place: number,
              ): Promise<IAutoMovieDeliveryContentAudit.IStream> =>
                asked[place]
                  ? runDeliverySourceAudioDecode(
                      props.ffmpeg,
                      source,
                      (result.frames.length * result.frameRate.denominator) /
                        result.frameRate.numerator,
                      soundFormat,
                      thresholds.silence,
                      run,
                    )
                  : {
                      success: false,
                      type: "uncovered",
                      reason: "The delivered track has no silence to compare with its source",
                    },
            ),
          );
        }

        // Both read immutable inputs before the frame scratch is released.
        let listing: string | undefined;
        const [streams, referencePicture]: [
          IAutoMovieDeliveryContentAudit.IProps["streams"],
          IAutoMovieDeliveryContentAudit.IStream,
        ] = await Promise.all([
          decodeDelivery(
            props.ffmpeg,
            candidate,
            expected,
            thresholds,
            run,
            createLoudnessMeter,
            (log: string): void => { listing = log; },
            boxes,
          ),
          decodeReferencePicture(),
        ]);
        const reference: IAutoMovieDeliveryContentAudit.IStreams = {
          video: referencePicture,
          audio: await decodeReferenceSound(streams.audio),
        };
        attempt.delivery = props.host.render.AutoMovieRenderDelivery.auditContent(
          {
            source: attempt.source,
            expected,
            thresholds,
            streams,
            reference,
          },
        );

        // The file is compared with the picture and sound profiles of its types.
        // A stated format is compared with its own order. A transparent layer
        // instead holds each drawn PNG frame as one sample.
        attempt.profile = alpha !== null
          ? await auditAlphaSamples({
              path: candidate,
              digests: alphaDigests,
              boxes,
              samples: alpha.samples,
            })
          : format !== undefined
            ? await auditDeliveryFormat({
                render: props.host.render.AutoMovieRenderDelivery,
                ffmpeg: props.ffmpeg,
                path: candidate,
                spec: {
                  ...delivery.encoding,
                  frameFormat: {
                    width: session.subject.width,
                    height: session.subject.height,
                    fps: session.subject.fps,
                  },
                },
                frameCount: result.frames.length,
                frameRate: result.frameRate,
                audio: result.audio.length,
                listing,
                run,
                boxes,
              })
            : await auditDeliveryProfile({
                render: props.host.render,
                path: candidate,
                width: session.subject.width,
                height: session.subject.height,
                frameRate: auditRate,
                audio: result.audio.length,
                boxes,
              });
      } catch (cause) {
        unfinished =
          `unfinished-audit: ${cause instanceof Error ? cause.message : String(cause)}`;
      }
      const found: readonly string[] = [
        ...(unfinished === null ? [] : [unfinished]),
        ...listReleaseFindings(
          props.host.render.AutoMovieRenderDelivery,
          attempt.diagnostics,
          attempt.delivery?.findings ?? [],
          delivery.checks,
          attempt.delivery ?? undefined,
        ),
        ...(attempt.profile ?? []).map(
          (finding: IDeliveryProfileFinding): string =>
            `unsupported-${finding.media}-profile.${finding.field}: expected ${finding.expected}, observed ${finding.observed}`,
        ),
        // Unmeasured and inconclusive lines stand in the sound record alone.
        // `film` judged the entry by these limits.
        ...(attempt.sound?.lipSync ?? []).flatMap(
          (entry: IAutoMovieDialogueLipSync): string[] =>
            entry.status === "measured" && entry.verdict === "fail"
              ? [
                  `lip-sync ${entry.line}: the sound is ${Math.abs(entry.lagMilliseconds).toFixed(1)} ms ${entry.lagMilliseconds < 0 ? "before" : "after"} the picture; at most ${-AutoMovieFilmLipSync.leadMilliseconds} ms before and ${AutoMovieFilmLipSync.lagMilliseconds} ms after are accepted`,
                ]
              : [],
        ),
      ];
      acknowledge("audit");
      attempt.findings = [
        ...[...redrawn, ...lacks].map(({ reason }: IAutoMovieVideoEncodingError): string => reason),
        ...found,
      ];
      const findings: (
        | IAutoMovieVideoEncodingError
        | IAutoMovieDeliveryDecodeError
      )[] = [
        ...(referenceVideo.success ? [] : referenceVideo.errors).map(
          (
            error: IAutoMovieDeliveryDecodeError,
          ): IAutoMovieDeliveryDecodeError => ({
            ...error,
            severity: "warning",
          }),
        ),
        ...found.map(describeAuditFinding),
      ];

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
            frameRate: auditRate,
            frameCount: result.frames.length,
            width: session.subject.width,
            height: session.subject.height,
          },
          filmSha256: attempt.source.sha256,
          cameras: result.cameras ?? [],
          tracks: result.tracks ?? [],
          flow: result.flow ?? null,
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
      }, retained);
      return {
        success: true,
        ...(drawWarnings === undefined && findings.length === 0
          ? {}
          : { warnings: [...(drawWarnings ?? []), ...findings] }),
        value: {
          video,
          report,
          frames: result.frames.length,
          controls: controls === null ? null : controls.installed,
          backend: session.backend,
        },
      };
    } catch (cause) {
      if (recordingRefusal) throw cause;
      const finding: IAutoMovieVideoEncodingError = renderDeliveryFailure(
        phase,
        cause,
      );
      const value: AutoMovieHostRender.IRenderFailureOutput =
        await recordFailure(
          { phase, message: finding.reason, findings: [finding] },
          cause,
        );
      return {
        success: false,
        value,
        errors: [finding],
        warnings: drawWarnings,
      };
    }
  }
  let rendered: IAutoMovieResult<
    AutoMovieHostRender.IRenderVideoResult,
    IAutoMovieVideoEncodingError | IAutoMovieDeliveryDecodeError,
    AutoMovieHostRender.IRenderFailureOutput | null
  >;
  try {
    rendered = await renderAttempt();
  } catch (cause: unknown) {
    rendered = {
      success: false,
      value: null,
      errors: [...priorFindings, renderDeliveryFailure(phase, cause)],
      warnings: drawWarnings,
    };
  }

  // Cleanup cannot replace an already published film or its original failure.
  async function clean(
    resource: string,
    release: () => Promise<void> | undefined,
  ): Promise<IAutoMovieVideoEncodingError | null> {
    try {
      await release();
      return null;
    } catch (cause: unknown) {
      return {
        ...renderDeliveryFailure(resource, cause),
        kind: "cleanup",
        severity: rendered.success ? "warning" : "error",
        expected: "The render releases its temporary resources.",
      };
    }
  }
  // A failed restore turns the private directory into a recovery location.
  // Only the disposable candidates can then be removed.
  const discard: string[] = staging === undefined
    ? []
    : retained.length === 0
      ? [staging]
      : [
          path.join(staging, file),
          path.join(staging, PRODUCTION_FILES.report),
          path.join(staging, PRODUCTION_FILES.controls),
        ];
  const cleaned: (IAutoMovieVideoEncodingError | null)[] = await Promise.all([
    clean("session.close", (): Promise<void> | undefined => session?.close()),
    ...discard.map((target: string) =>
      clean("staging.remove", () => fs.rm(target, { recursive: true, force: true })),
    ),
    clean("scratch.remove", (): Promise<void> | undefined =>
      scratch === undefined ? undefined : fs.rm(scratch, { recursive: true }),
    ),
    clean("candidate.remove", (): Promise<void> | undefined =>
      rendered.success ? fs.rm(blockedVideo, { force: true }) : undefined,
    ),
    clean("failed-report.remove", (): Promise<void> | undefined =>
      rendered.success ? fs.rm(failedReport, { force: true }) : undefined,
    ),
  ]);
  // Keep the reservation until the filesystem effects on this output finish.
  if (reservationTicket !== undefined)
    cleaned.push(
      await clean(
        "reservation.release",
        (): Promise<void> =>
          releaseRenderOutput(reservation, reservationTicket),
      ),
    );
  const cleanupFindings: IAutoMovieVideoEncodingError[] = cleaned.filter(
    (
      finding: IAutoMovieVideoEncodingError | null,
    ): finding is IAutoMovieVideoEncodingError => finding !== null,
  );
  if (cleanupFindings.length === 0) return rendered;
  return rendered.success
    ? {
        ...rendered,
        warnings: [...(rendered.warnings ?? []), ...cleanupFindings],
      }
    : { ...rendered, errors: [...rendered.errors, ...cleanupFindings] };
}

/** What an audit found in a published film. */
function describeAuditFinding(reason: string): IAutoMovieVideoEncodingError {
  return {
    ...renderDeliveryFailure("audit", reason),
    severity: "warning",
    expected: "A film whose audits find nothing.",
    fix: "Watch the film at the named place, then correct its cause or declare it in the delivery.",
  };
}

/** A stored file of the checkpoint that was drawn again. */
function describeRedrawnFile(
  { file, reason }: IOpenRenderCheckpointResult["receipt"]["redrawn"][number],
): IAutoMovieVideoEncodingError {
  return {
    ...renderDeliveryFailure("checkpoint", reason),
    kind: "draw",
    severity: "warning",
    value: file,
    expected: "Stored frames that read as they were written.",
    fix: "Nothing for the film, which was drawn again there. Delete the set-aside file, and check the disk when it happens often.",
  };
}

/** Keep the phase that failed and its original host failure. */
function renderDeliveryFailure(
  phase: string,
  cause: unknown,
): IAutoMovieVideoEncodingError {
  return {
    domain: "video-encoding",
    kind: "delivery",
    severity: "error",
    path: `delivery.${phase}`,
    value: cause,
    expected: "A completed render and a releasable delivery.",
    reason: cause instanceof Error ? cause.message : String(cause),
    fix: "Address the reported render or delivery failure before retrying.",
  };
}

/** Report the reference stream that could not be decoded during encoding. */
function refusedReferenceVideo(
  cause: unknown,
): IAutoMovieResult<IDeliveryVideoLog, IAutoMovieDeliveryDecodeError, null> {
  return {
    success: false,
    value: null,
    errors: [
      {
        domain: "inspection",
        kind: "delivery-decode",
        severity: "error",
        path: "reference.video",
        value: cause,
        expected: "Complete video reference-decode evidence",
        reason: cause instanceof Error ? cause.message : String(cause),
        fix: "Run the delivery render again with a working reference decoder",
      },
    ],
  };
}

/** What the encoder's reference decoder and the drawn PNG frames left behind. */
interface IStreamedDelivery {
  readonly reference: IAutoMovieResult<
    IDeliveryVideoLog,
    IAutoMovieDeliveryDecodeError,
    null
  >;
  /** The SHA-256 of each transparent frame's PNG; empty for an opaque film. */
  readonly alphaDigests: readonly string[];
}

interface IStagedControls {
  readonly staged: string;
  readonly installed: string;
}

/**
 * Writes a control folder's `record.json`, the file a generation request names
 * and a manifest digests.
 */
async function writeControlRecord(
  folder: string,
  record: IAutoMovieControlRecord,
): Promise<void> {
  await writeRenderReportJson(
    path.join(folder, PRODUCTION_FILES.record),
    record,
  );
}

/** Keep a previous report while the corresponding film is being recovered. */
async function hasReport(report: string): Promise<boolean> {
  try {
    return (await fs.stat(report)).isFile();
  } catch (error) {
    if (readErrorCode(error) !== "ENOENT") throw error;
    return false;
  }
}
