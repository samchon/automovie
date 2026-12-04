import type { AutoMovieEngineCaptureRecord } from "@automovie/engine";
import type {
  IAutoMovieCaptureCellComparison,
  IAutoMovieCaptureCellRecord,
  IAutoMovieCaptureCompleteRecord,
  IAutoMovieCaptureFindingDiff,
  IAutoMovieCapturePlanRequest,
  IAutoMovieCaptureStorage,
  IAutoMovieCaptureVideoSource,
  IAutoMovieDeliveryContentAudit,
} from "@automovie/interface";
import type * as Render from "@automovie/render";
import { createHash } from "node:crypto";
import * as fs from "node:fs/promises";
import * as path from "node:path";

import type { AutoMovieFfmpegStaticPath } from "../internal/ffmpeg/AutoMovieFfmpegStaticPath";
import { resolveFfmpeg } from "../internal/ffmpeg/resolveFfmpeg";
import { runFfmpeg } from "../internal/ffmpeg/runFfmpeg";
import { AutoMovieCliFile } from "../file/AutoMovieCliFile";
import { readPageBackend } from "../internal/page/readPageBackend";
import { readPageTimeout } from "../internal/page/readPageTimeout";
import { splitPageHostOptions } from "../internal/page/splitPageHostOptions";
import { AutoMovieCliProduction } from "../production/AutoMovieCliProduction";
import type { AutoMovieCliCaptureBackend } from "./AutoMovieCliCaptureBackend";
import { AutoMovieCliCaptureHost } from "./AutoMovieCliCaptureHost";
import type { AutoMovieCliCaptureTypes } from "./AutoMovieCliCaptureTypes";
import type { IAutoMovieCliChromium } from "./IAutoMovieCliChromium";
import { AUTOMOVIE_CAPTURE_OPTIONS } from "../internal/capture/AUTOMOVIE_CAPTURE_OPTIONS";
import type { IWorldRootSeal } from "../internal/capture/IWorldRootSeal";
import type { IWorldRootSealWritten } from "../internal/capture/IWorldRootSealWritten";
import { beginCaptureStage } from "../internal/capture/beginCaptureStage";
import { digestCaptureSource } from "../internal/capture/digestCaptureSource";
import { readVideoPresentation } from "../internal/capture/readVideoPresentation";
import { sealWorldRoot } from "../internal/capture/sealWorldRoot";

/*
 * The command that installs the Chromium build the production's
 * `playwright-core` pins for headless use; `playwright-core`'s own command, so
 * the revision is the one the production launches.
 */
const INSTALL: string = "npx playwright-core install chromium-headless-shell";

/**
 * Public command and helper operations for deterministic AutoMovie capture. The
 * capture host class is separately exposed as `AutoMovieCliCaptureHost` and
 * shared with rendering.
 */
export namespace AutoMovieCliCapture {
  /** Capture a production subject or the frames of an encoded video file. */
  export async function capture(
    props: AutoMovieCliCaptureTypes.Props,
  ): Promise<number> {
    const { root } = props;
    const observe: AutoMovieCliCaptureHost.Observer | undefined =
      props.env.AUTOMOVIE_CAPTURE_TIMING === "1"
        ? createCaptureTimingObserver()
        : undefined;
    const render: typeof Render = AutoMovieCliProduction.loadModule<
      typeof Render
    >(root, "@automovie/render");
    const options: ReturnType<typeof AutoMovieCliCapture.readHostOptions> =
      AutoMovieCliCapture.readHostOptions(
        render.AutoMovieRenderCapture.readArguments(props.args),
      );
    // Both read modes answer from retained bytes or arithmetic, so neither
    // opens a browser, a decoder or the capture folder.
    if (options.retained !== null)
      return printRetainedFrames(
        await AutoMovieCliCapture.readRetainedFrames({
          ...options.retained,
          root,
          render,
        }),
      );
    if (options.review !== null) {
      process.stdout.write(
        JSON.stringify(
          render.AutoMovieRenderCapture.planReviewFrames(options.review),
        ) + "\n",
      );
      return 0;
    }
    const request: IAutoMovieCapturePlanRequest =
      render.AutoMovieRenderCapture.parsePlanRequest(options.request);

    function recordPath(folder: string): string {
      return path.join(
        folder,
        ...(request.round === null ? [] : ["rounds", request.round]),
        "record.json",
      );
    }
    function admitFolder(folder: string): void {
      if (props.expectedRecord === undefined) return;
      const file: string = recordPath(folder);
      if (path.relative(props.expectedRecord, file) !== "")
        throw new Error(
          `The configured capture would write ${file}. The check declares ${props.expectedRecord}.`,
        );
    }
    if (options.out !== null && props.expectedRecord !== undefined)
      admitFolder(path.resolve(root, options.out));

    let recordText: string | undefined;
    // A world-root seal digests the record text, so it keeps that text too.
    const storage: IAutoMovieCaptureStorage =
      props.recorded === undefined && options.worldRoot === null
        ? fs
        : {
            ...fs,
            writeFile: async (
              file: string,
              data: Parameters<IAutoMovieCaptureStorage["writeFile"]>[1],
            ): Promise<void> => {
              await fs.writeFile(file, data);
              if (
                typeof data === "string" &&
                path.basename(file) === "record.json"
              )
                recordText = data;
            },
          };

    let record: IAutoMovieCaptureCompleteRecord;
    let backend: string;
    let folder: string;
    let sealed: IWorldRootSealWritten | undefined;
    let drawn: (() => void) | undefined;
    let reused: number = 0;
    const module: string | null = options.module;
    if (options.file !== null) {
      // A video file: probe it, then capture its own frames.
      const file: string = path.resolve(root, options.file);
      const name: string = request.subject ?? path.parse(file).name;
      folder = path.resolve(
        root,
        options.out ?? path.join("media", "capture", name),
      );
      if (options.out === null) admitFolder(folder);
      const ffmpeg: string = resolveFfmpeg({
        env: props.env,
        load: (id: "ffmpeg-static"): AutoMovieFfmpegStaticPath =>
          AutoMovieCliProduction.loadModule<AutoMovieFfmpegStaticPath>(
            root,
            id,
          ),
      });
      const fileSha256: string = await AutoMovieCliFile.hash(file);
      const probe: ReturnType<typeof AutoMovieCliCapture.readVideoProbe> =
        AutoMovieCliCapture.readVideoProbe(
          await runFfmpeg(ffmpeg, [
            "-hide_banner",
            "-threads",
            "1",
            "-i",
            file,
            "-map",
            "0:v:0",
            "-vf",
            "showinfo=checksum=0",
            "-frames:v",
            "1",
            "-f",
            "null",
            "-",
          ]),
        );
      record = await render.AutoMovieRenderCapture.runVideo({
        file,
        subject: { name, ...probe },
        streamIndex: probe.streamIndex,
        request,
        storage,
        root: folder,
        run: async (args: readonly string[]): Promise<void> => {
          await runFfmpeg(ffmpeg, args);
        },
        extract: async (
          args: readonly string[],
          frames: readonly number[],
        ): Promise<IAutoMovieCaptureVideoSource.IPresentation> => {
          const log: string = await runFfmpeg(ffmpeg, args);
          if ((await AutoMovieCliFile.hash(file)) !== fileSha256)
            throw new Error(
              `Video ${file} changed during capture. Run the capture again.`,
            );
          return readVideoPresentation(
            log,
            probe.streamIndex,
            fileSha256,
            frames,
          );
        },
        revision: AutoMovieCliProduction.readRevision(root),
      });
      backend = `ffmpeg ${ffmpeg}`;
    } else if (module !== null) {
      // A drawn subject, through the draw page in headless Chromium.
      drawn = beginCaptureStage(observe, "capture-command");
      const host: AutoMovieCliCaptureHost = await AutoMovieCliCaptureHost.open({
        root,
        module,
        backend: options.backend,
        timeout: options.timeout,
        env: props.env,
        ...(observe === undefined ? {} : { observe }),
      });
      const seal: IWorldRootSeal | null =
        options.worldRoot === null
          ? null
          : await sealWorldRoot(
              root,
              [module, ...(options.props === null ? [] : [options.props])],
              options.worldRoot,
            );
      try {
        // Every drawn capture journals its stills, so one interrupted without
        // --resume can still be resumed; only a provable source journals.
        const digested: (() => void) | undefined = beginCaptureStage(
          observe,
          "source-digest",
        );
        const source: string | null = await digestCaptureSource({
          root,
          module,
          props: options.props,
          backend: host.backend,
        });
        digested?.();
        if (options.resume && source === null)
          throw new Error(
            "Capture --resume needs the production in a git checkout, which proves the source each still was drawn from",
          );
        record = await host.capture({
          request,
          ...(source === null
            ? {}
            : {
                resume: {
                  source,
                  reuse: options.resume,
                  reused: (): void => {
                    reused++;
                  },
                },
              }),
          props:
            options.props === null
              ? null
              : JSON.parse(
                  await fs.readFile(path.resolve(root, options.props), "utf8"),
                ),
          ...(options.out === null ? { admitFolder } : { out: options.out }),
          storage,
          // The record stores the section as an open JSON object.
          ...(seal === null
            ? {}
            : { section: { worldRoot: seal.section.worldRoot } }),
        });
      } finally {
        await host.close();
      }
      backend = host.backend;
      folder = path.resolve(
        root,
        options.out ?? path.join("media", "capture", record.subject.name),
      );
      if (seal !== null) {
        if (recordText === undefined)
          throw new Error("The capture completed without writing its record.");
        sealed = await seal.finish(recordPath(folder), recordText);
      }
    } else
      throw new Error(
        "Capture needs --module <subject module> to draw a subject, or --file <video> to capture a video file",
      );

    // What was written, and what was not drawn.
    const failed: FailedCell[] = record.rows.filter(
      (row: IAutoMovieCaptureCellRecord): row is FailedCell => !row.success,
    );
    const lines: string[] = [
      `capture ${record.subject.name}: ${record.rows.length - failed.length} of ${record.rows.length} cells drawn into ${folder}`,
      `backend ${backend}`,
      ...(options.resume
        ? [`resumed ${reused} of ${record.rows.length} cells`]
        : []),
      ...(sealed === undefined
        ? []
        : [`world root manifest ${sealed.file} sha256 ${sealed.sha256}`]),
      ...record.sheets.map((sheet: string): string => path.join(folder, sheet)),
      ...failed.map(
        (row: FailedCell): string => `not drawn ${row.name}: ${row.cause}`,
      ),
      ...(record.comparison === null
        ? []
        : record.comparison.entries.flatMap(
            (entry: IAutoMovieCaptureCellComparison): string[] =>
              entry.state === "unmatched"
                ? [
                    `unmatched ${entry.current ?? entry.earlier}: ${entry.cause}`,
                  ]
                : entry.mode === "difference" && entry.changed !== 0
                  ? [`changed ${entry.current}: ${entry.changed} pixels`]
                  : [],
          )),
      ...(record.comparison === null
        ? []
        : describeFindings(record.comparison.findings)),
    ];
    if (props.recorded !== undefined) {
      if (recordText === undefined)
        throw new Error("The capture completed without writing its record.");
      props.recorded(recordPath(folder), recordText);
    }
    const output: string = `${lines.join("\n")}\n`;
    drawn?.();
    if (props.write === undefined) process.stdout.write(output);
    else props.write(output);
    return failed.length === 0 ? 0 : 1;
  }

  /**
   * Read verified native PNGs from a complete capture without drawing or
   * decoding. The expected record digest pins the source capture. Each picture
   * must also match the requested view, pass and native source identity and
   * retain its own byte digest. Each picture reports the recorded inspection
   * that drew it, so only an empty one identifies a frame drawn in delivery
   * mode. A missing or ambiguous frame returns its cause in the bounded result.
   * An invalid request or record identity, or a drawn record without its
   * request, rejects the lookup.
   */
  export async function readRetainedFrames(
    props: AutoMovieCliCaptureTypes.IReadRetainedFramesProps,
  ): Promise<AutoMovieCliCaptureTypes.IRetainedFrames> {
    const { AutoMovieEngineCaptureRecord } = await import("@automovie/engine");
    const { fromFrame, endFrame, source } = props;
    const limit: number = props.limit ?? 32;
    if (fromFrame < 0 || endFrame <= fromFrame || limit < 1 || limit > 256)
      throw new Error(
        "Retained capture needs a nonempty native frame range and a limit from 1 through 256.",
      );
    if (source.type === "drawn") {
      if (source.projectionKey.length === 0)
        throw new Error(
          "A retained drawn capture needs an exact projection key.",
        );
    } else if (source.streamIndex < 0)
      throw new Error(
        "A retained video capture needs a nonnegative stream index.",
      );
    const recordFile: string = path.resolve(props.root, props.record);
    const recordBytes: Buffer = await fs.readFile(recordFile);
    if (digest(recordBytes) !== props.recordSha256)
      throw new Error(
        `Capture record ${recordFile} does not match its expected SHA-256.`,
      );
    const value: unknown = JSON.parse(recordBytes.toString("utf8"));
    const stored: AutoMovieEngineCaptureRecord.IRetainedFrames | null =
      AutoMovieEngineCaptureRecord.retainedFrames(value);
    if (stored === null || stored.subject !== props.subject)
      throw new Error(
        `Capture record ${recordFile} does not describe the complete subject ${props.subject}.`,
      );

    const checkedClock: ReadonlyMap<
      number,
      IAutoMovieDeliveryContentAudit.ITimestamp
    > | null =
      source.type === "video" ? videoClock(stored.source, source) : null;
    if (source.type === "drawn" && stored.source.type !== "drawn")
      throw new Error(
        "A decoded file capture cannot qualify as a drawn camera projection.",
      );
    const render: AutoMovieCliCaptureTypes.IRetainedRender | null =
      source.type === "drawn"
        ? (props.render ??
          AutoMovieCliProduction.loadModule<AutoMovieCliCaptureTypes.IRetainedRender>(
            props.root,
            "@automovie/render",
          ))
        : null;
    const cameras: AutoMovieCliCaptureTypes.IRetainedProjectionKeys | null =
      render?.AutoMovieRenderInspectionCamera ?? null;
    const inspection: string =
      render === null ? "" : recordedInspection(render, value, recordFile);
    const stop: number = fromFrame + Math.min(limit, endFrame - fromFrame);
    const byFrame: Map<number, AutoMovieEngineCaptureRecord.IRetainedStill[]> =
      new Map();
    for (const row of stored.stills) {
      const index: number | null = row.time.frame;
      if (
        index === null ||
        index < fromFrame ||
        index >= stop ||
        row.view !== props.view ||
        row.pass !== props.pass
      )
        continue;
      if (
        source.type === "drawn" &&
        (cameras === null ||
          cameras.recordedProjectionKey(row.camera) !== source.projectionKey)
      )
        continue;
      const rows: AutoMovieEngineCaptureRecord.IRetainedStill[] =
        byFrame.get(index) ?? [];
      rows.push(row);
      byFrame.set(index, rows);
    }
    const frames: AutoMovieCliCaptureTypes.RetainedFrame[] = [];
    const directory: string = path.dirname(recordFile);
    for (let frame: number = fromFrame; frame < stop; ++frame)
      frames.push(
        await readPicture(
          directory,
          frame,
          byFrame.get(frame) ?? [],
          checkedClock,
          inspection,
        ),
      );
    return {
      requested: endFrame - fromFrame,
      truncated: stop < endFrame,
      frames,
    };
  }

  /** Launch headless Chromium for the requested capture backend. */
  export async function launchChromium(
    props: AutoMovieCliCaptureTypes.LaunchChromiumProps,
  ): Promise<AutoMovieCliCaptureTypes.ChromiumLaunch> {
    const plan: ReturnType<typeof AutoMovieCliCapture.planChromiumLaunch> =
      AutoMovieCliCapture.planChromiumLaunch(props.backend, props.env);
    let browser: IAutoMovieCliChromium.IBrowser;
    try {
      browser = await props.chromium.launch({
        headless: true,
        args: plan.args,
        ...(plan.executablePath === undefined
          ? {}
          : { executablePath: plan.executablePath }),
      });
    } catch (error) {
      const message: string =
        error instanceof Error ? error.message : String(error);
      if (/executable doesn't exist|executable does not exist/iu.test(message))
        throw new Error(
          `No Chromium is installed for capture; run ${INSTALL} in the production, or set CHROME_PATH to a Chromium executable`,
          { cause: error },
        );
      throw new Error(`Chromium did not start for the ${plan.name} backend`, {
        cause: error,
      });
    }
    return { browser, backend: `${plan.name}; Chromium ${browser.version()}` };
  }

  /** Plan Chromium switches and executable for a capture backend. */
  export function planChromiumLaunch(
    backend: AutoMovieCliCaptureBackend,
    env: Readonly<Record<string, string | undefined>>,
  ): AutoMovieCliCaptureTypes.ChromiumLaunchPlan {
    const chrome: string | undefined = env.CHROME_PATH?.trim();
    return {
      args:
        backend === "software"
          ? ["--use-gl=angle", "--use-angle=swiftshader"]
          : ["--use-gl=angle", "--use-angle=default", "--ignore-gpu-blocklist"],
      ...(chrome === undefined || chrome === ""
        ? {}
        : { executablePath: chrome }),
      name: backend === "software" ? "swiftshader" : "gpu",
    };
  }

  /** Separate capture host options from the capture request options. */
  export function readHostOptions(
    values: ReadonlyMap<string, string>,
  ): AutoMovieCliCaptureTypes.HostOptions {
    // `--resume` is a switch, read as the empty string, which the shared host
    // split refuses as a missing value; so it is taken out first.
    const resumeText: string | undefined = values.get("resume");
    if (resumeText !== undefined && resumeText !== "")
      throw new Error("Capture --resume is a switch and takes no value");
    const rest: Map<string, string> = new Map(values);
    rest.delete("resume");
    const { taken, request }: ReturnType<typeof splitPageHostOptions> =
      splitPageHostOptions(rest, AUTOMOVIE_CAPTURE_OPTIONS, "Capture");
    const module: string | null = taken.get("module") ?? null;
    const file: string | null = taken.get("file") ?? null;
    const out: string | null = taken.get("out") ?? null;
    const retained: AutoMovieCliCaptureTypes.IRetainedQuery | null =
      readRetained(taken, request);
    const review: AutoMovieCliCaptureTypes.IReviewQuery | null =
      readReview(taken);
    if (retained !== null && review !== null)
      throw new Error("Capture takes --retained or --review-rate, not both");
    if (retained !== null || review !== null) {
      if (module !== null || file !== null)
        throw new Error(
          "Capture --retained and --review-rate read no --module or --file",
        );
    } else if (module !== null && file !== null)
      throw new Error("Capture takes --module or --file, not both");
    else if (module === null && file === null)
      throw new Error(
        "Capture needs --module <subject module> to draw a subject, or --file <video> to capture a video file",
      );
    const worldRoot: AutoMovieCliCaptureTypes.IWorldRootQuery | null =
      readWorldRoot(taken.get("world-root"));
    if (worldRoot !== null && module === null)
      throw new Error("Capture --world-root seals a drawn subject's --module");
    // Only a drawn capture journals its stills; a video file's are one FFmpeg
    // extraction, and the read modes draw nothing.
    const resume: boolean = resumeText !== undefined;
    if (resume && module === null)
      throw new Error("Capture --resume resumes a drawn subject's --module");
    return {
      module,
      file,
      props: taken.get("props") ?? null,
      out,
      worldRoot,
      resume,
      backend: readPageBackend(taken.get("backend"), "Capture"),
      timeout: readPageTimeout(taken.get("timeout-ms")),
      retained,
      review,
      request,
    };
  }

  /**
   * Read the first video stream's absolute index, raster and nominal clock from
   * FFmpeg's first-input log. The filter's rational rate wins when available.
   * Actual picture PTS requires the later selected extraction.
   */
  export function readVideoProbe(
    log: string,
  ): AutoMovieCliCaptureTypes.VideoProbe {
    const duration: RegExpMatchArray | null = log.match(
      /Duration:\s*(\d+):(\d{2}):(\d{2}(?:\.\d+)?)/u,
    );
    if (duration === null)
      throw new Error("FFmpeg reported no duration for the video");
    const stream: string | undefined = log
      .split(/\r?\n/u)
      .find((line: string): boolean =>
        /^\s*Stream #0:\d+(?:\[[^\]]*\])?(?:\([^)]*\))?:\s*Video:/u.test(line),
      );
    if (stream === undefined)
      throw new Error("FFmpeg reported no video stream in the file");
    const streamIndex: number = Number(
      /^\s*Stream #0:(\d+)/u.exec(stream)?.[1],
    );
    const size: RegExpMatchArray | null = stream.match(
      /[ ,](\d{2,5})x(\d{2,5})[ ,[]/u,
    );
    const exact: RegExpMatchArray | null =
      /^\[Parsed_showinfo_\d+ @ [^\r\n]+?\] config in time_base:\s*\d+\/\d+,\s*frame_rate:\s*(\d+)\/(\d+)(?=\s|$)/mu.exec(
        log,
      );
    const numerator: number = Number(exact?.[1]);
    const denominator: number = Number(exact?.[2]);
    const printed: RegExpMatchArray | null =
      stream.match(/([\d.]+) fps/u) ?? stream.match(/([\d.]+) tbr/u);
    const fps: number | null =
      Number.isSafeInteger(numerator) &&
      numerator > 0 &&
      Number.isSafeInteger(denominator) &&
      denominator > 0
        ? numerator / denominator
        : printed === null
          ? null
          : Number(printed[1]);
    if (size === null || fps === null || !Number.isSafeInteger(streamIndex))
      throw new Error(
        `FFmpeg reported no size or rate for the video stream: ${stream.trim()}`,
      );
    return {
      streamIndex,
      durationSeconds:
        Number(duration[1]) * 3600 +
        Number(duration[2]) * 60 +
        Number(duration[3]),
      fps,
      width: Number(size[1]),
      height: Number(size[2]),
    };
  }
}

/* Report times relative to the capture invocation on the CLI diagnostic stream. */
function createCaptureTimingObserver(): AutoMovieCliCaptureHost.Observer {
  const started: number = performance.now();
  return (activity: AutoMovieCliCaptureHost.Activity): void => {
    const event = {
      ...activity,
      sinceStartMilliseconds: performance.now() - started,
    };
    process.stderr.write(`capture timing ${JSON.stringify(event)}\n`);
  };
}

/*
 * The finding outcome, then each fixed, new, worse or unmatched finding, one
 * per line.
 */
function describeFindings(diff: IAutoMovieCaptureFindingDiff): string[] {
  if (!diff.success)
    return [
      `findings not compared: no diagnostics in ${diff.lacking
        .map((side: "earlier" | "current"): string =>
          side === "earlier" ? "the earlier round" : "this capture",
        )
        .join(" or ")}`,
    ];
  return [
    `findings ${diff.outcome}`,
    ...diff.entries.flatMap(
      (entry: IAutoMovieCaptureFindingDiff.IEntry): string[] => {
        const name: string = `${entry.category} ${entry.check} ${entry.code} ${entry.key} in ${entry.scope}`;
        return entry.state === "unmatched"
          ? [`unmatched ${name}: ${entry.cause}`]
          : entry.state === "carried"
            ? entry.change === "worse"
              ? [`worse ${name}`]
              : []
            : [`${entry.state} ${name}`];
      },
    ),
  ];
}

/*
 * Print a retained lookup as one JSON line without the PNG bytes, which stay
 * at their recorded file. An unavailable frame is unverified evidence, so it
 * sets status 1 like an undrawn capture cell.
 */
function printRetainedFrames(
  found: AutoMovieCliCaptureTypes.IRetainedFrames,
): number {
  process.stdout.write(
    JSON.stringify({
      requested: found.requested,
      truncated: found.truncated,
      frames: found.frames.map(
        (
          frame: AutoMovieCliCaptureTypes.RetainedFrame,
        ): AutoMovieCliCaptureTypes.IUnavailableFrame | IPrintedPicture =>
          !frame.success
            ? frame
            : {
                success: true,
                frame: frame.frame,
                file: frame.file,
                fileSha256: frame.fileSha256,
                inspection: frame.inspection,
                ...(frame.presentation === undefined
                  ? {}
                  : { presentation: frame.presentation }),
              },
      ),
    }) + "\n",
  );
  return found.frames.some(
    (frame: AutoMovieCliCaptureTypes.RetainedFrame): boolean => !frame.success,
  )
    ? 1
    : 0;
}

/* A retained picture as printed: its address and identity, not its bytes. */
type IPrintedPicture = Omit<AutoMovieCliCaptureTypes.IRetainedPicture, "bytes">;

/* A capture row whose cell was not drawn. */
type FailedCell = IAutoMovieCaptureCellRecord.ICellMetadata &
  IAutoMovieCaptureCellRecord.IFailed;

function videoClock(
  stored: AutoMovieEngineCaptureRecord.IRetainedSource,
  source: AutoMovieCliCaptureTypes.IVideoSource,
): ReadonlyMap<number, IAutoMovieDeliveryContentAudit.ITimestamp> {
  const clock: AutoMovieEngineCaptureRecord.IRetainedVideoClock | undefined =
    stored.type === "video" ? stored.clock : undefined;
  if (clock?.success === false && clock.reason === "invalid-frame")
    throw new Error(
      "The retained decoder clock contains an invalid or duplicate native frame.",
    );
  if (
    clock?.success !== true ||
    clock.fileSha256 !== source.fileSha256 ||
    clock.streamIndex !== source.streamIndex
  )
    throw new Error(
      "The retained record has no exact decoder clock for the expected file and stream.",
    );
  return clock.times;
}

/*
 * Marks, labels, selections, sections and other inspection keys change the
 * pixels of a beauty still, so a lookup reports the recorded inspection that
 * drew it. Only an empty text identifies a frame drawn in delivery mode. A
 * file capture has no inspection, since its pixels come from the decoder.
 */
function recordedInspection(
  render: AutoMovieCliCaptureTypes.IRetainedRender,
  value: unknown,
  recordFile: string,
): string {
  const pairs: unknown =
    value !== null && typeof value === "object"
      ? (value as Readonly<Record<string, unknown>>).request
      : undefined;
  if (
    !Array.isArray(pairs) ||
    !pairs.every(
      (pair: unknown): boolean =>
        Array.isArray(pair) &&
        pair.length === 2 &&
        typeof pair[0] === "string" &&
        typeof pair[1] === "string",
    )
  )
    throw new Error(
      `Capture record ${recordFile} does not record the request that drew its stills.`,
    );
  const request: IAutoMovieCapturePlanRequest =
    render.AutoMovieRenderCapture.parsePlanRequest(
      new URLSearchParams(pairs as string[][]),
    );
  return new URLSearchParams(
    render.AutoMovieRenderInspectionRequest.formatRequest(
      request.inspection,
    ).filter(([key]: [string, string]): boolean => key !== "shade"),
  ).toString();
}

async function readPicture(
  directory: string,
  frame: number,
  rows: readonly AutoMovieEngineCaptureRecord.IRetainedStill[],
  clock: ReadonlyMap<number, IAutoMovieDeliveryContentAudit.ITimestamp> | null,
  inspection: string,
): Promise<AutoMovieCliCaptureTypes.RetainedFrame> {
  function unavailable(
    reason: string,
  ): AutoMovieCliCaptureTypes.IUnavailableFrame {
    return {
      success: false,
      frame,
      reason,
    };
  }
  if (rows.length !== 1)
    return unavailable(
      rows.length === 0
        ? "No still matched the view, pass and source."
        : "More than one still matched the requested frame.",
    );
  const presentation: IAutoMovieDeliveryContentAudit.ITimestamp | undefined =
    clock?.get(frame);
  if (clock !== null && presentation === undefined)
    return unavailable("The selected frame has no exact decoder timestamp.");
  const row: AutoMovieEngineCaptureRecord.IRetainedStill = rows[0]!;
  if (
    row.file === null ||
    !/^[^/\\:]+\.png$/u.test(row.file) ||
    row.fileSha256 === undefined
  )
    return unavailable(
      "The still does not have a local PNG name and byte digest.",
    );
  const file: string = path.join(directory, row.file);
  let bytes: Buffer;
  try {
    bytes = await fs.readFile(file);
  } catch (error) {
    // Only the file system's own refusal, which names its code, leaves the
    // frame unverified; any other error propagates.
    if (error instanceof Error && "code" in error)
      return unavailable(
        `The stored PNG could not be read (${String(error.code)}).`,
      );
    throw error;
  }
  if (digest(bytes) !== row.fileSha256)
    return unavailable("The stored PNG does not match its byte digest.");
  return {
    success: true,
    frame,
    file,
    fileSha256: row.fileSha256,
    bytes,
    inspection,
    ...(presentation === undefined ? {} : { presentation }),
  };
}

function digest(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

/* The lookup options, decoded from argv text. */
function readRetained(
  taken: ReadonlyMap<string, string>,
  request: ReadonlyMap<string, string>,
): AutoMovieCliCaptureTypes.IRetainedQuery | null {
  const record: string | undefined = taken.get("retained");
  const dependent: readonly string[] = [
    "record-sha256",
    "frames",
    "limit",
    "view",
    "pass",
    "projection-key",
    "video-sha256",
    "stream",
  ];
  if (record === undefined) {
    const stray: string | undefined = dependent.find((key: string): boolean =>
      taken.has(key),
    );
    if (stray !== undefined)
      throw new Error(`Capture option --${stray} needs --retained <record>`);
    return null;
  }
  const recordSha256: string = required(taken, "record-sha256", "--retained");
  const [fromFrame, endFrame] = wholePair(
    required(taken, "frames", "--retained"),
    "frames",
  );
  const subject: string | undefined = request.get("subject");
  if (subject === undefined)
    throw new Error("Capture --retained needs subject=<name> of the record");
  const projectionKey: string | undefined = taken.get("projection-key");
  const videoSha256: string | undefined = taken.get("video-sha256");
  const stream: string | undefined = taken.get("stream");
  if ((projectionKey === undefined) === (videoSha256 === undefined))
    throw new Error(
      "Capture --retained needs --projection-key for a drawn record or --video-sha256 for a decoded one",
    );
  if ((videoSha256 === undefined) !== (stream === undefined))
    throw new Error("Capture --video-sha256 and --stream go together");
  const limit: string | undefined = taken.get("limit");
  return {
    record,
    recordSha256,
    subject,
    view: taken.get("view") ?? (projectionKey === undefined ? "file" : "film"),
    pass: taken.get("pass") ?? "beauty",
    fromFrame,
    endFrame,
    ...(limit === undefined ? {} : { limit: whole(limit, "limit") }),
    source:
      projectionKey !== undefined
        ? { type: "drawn", projectionKey }
        : {
            type: "video",
            fileSha256: videoSha256!,
            streamIndex: whole(stream!, "stream"),
          },
  };
}

/* The review planning options, decoded from argv text. */
function readReview(
  taken: ReadonlyMap<string, string>,
): AutoMovieCliCaptureTypes.IReviewQuery | null {
  const rate: string | undefined = taken.get("review-rate");
  if (rate === undefined) {
    for (const key of ["review-frames", "decisive"])
      if (taken.has(key))
        throw new Error(`Capture option --${key} needs --review-rate <rate>`);
    return null;
  }
  const [numerator, denominator = "1"] = rate.split("/");
  const decisive: string | undefined = taken.get("decisive");
  return {
    frameRate: [
      whole(numerator!, "review-rate"),
      whole(denominator, "review-rate"),
    ],
    frames: wholePair(
      required(taken, "review-frames", "--review-rate"),
      "review-frames",
    ),
    ...(decisive === undefined
      ? {}
      : {
          decisive: decisive
            .split(",")
            .map((pair: string): [number, number] =>
              wholePair(pair, "decisive"),
            ),
        }),
  };
}

/* The sealed root as `<role>=<path>`; the path's first name is its entity. */
function readWorldRoot(
  text: string | undefined,
): AutoMovieCliCaptureTypes.IWorldRootQuery | null {
  if (text === undefined) return null;
  const split: number = text.indexOf("=");
  if (split <= 0 || split === text.length - 1)
    throw new Error(`Capture --world-root "${text}" is not <role>=<path>`);
  return { role: text.slice(0, split), path: text.slice(split + 1) };
}

function required(
  taken: ReadonlyMap<string, string>,
  key: string,
  mode: string,
): string {
  const value: string | undefined = taken.get(key);
  if (value === undefined) throw new Error(`Capture ${mode} needs --${key}`);
  return value;
}

/* Argv carries digits only; anything else is not a frame address or count. */
function whole(text: string, key: string): number {
  if (!/^\d+$/u.test(text))
    throw new Error(`Capture --${key} "${text}" is not a whole number`);
  return Number(text);
}

function wholePair(text: string, key: string): [number, number] {
  const parts: string[] = text.split(":");
  if (parts.length !== 2)
    throw new Error(`Capture --${key} "${text}" is not <first>:<second>`);
  return [whole(parts[0]!, key), whole(parts[1]!, key)];
}
