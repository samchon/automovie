import type { IAutoMovieCapturePlanRequest, IAutoMovieCaptureStorage, IAutoMovieCaptureCompleteRecord, IAutoMovieCaptureVideoSource, IAutoMovieCaptureCellRecord, IAutoMovieCaptureCellComparison, IAutoMovieCaptureFindingDiff } from "@automovie/interface";
import type * as Render from "@automovie/render";
import * as fs from "node:fs/promises";
import * as path from "node:path";
import type { FfmpegStaticPath } from "../ffmpeg/FfmpegStaticPath";
import { resolveFfmpeg } from "../ffmpeg/resolveFfmpeg";
import { runFfmpeg } from "../ffmpeg/runFfmpeg";
import { hashFile } from "../file/hashFile";
import { loadProductionDependency } from "../production/imports/loadProductionDependency";
import { readProductionRevision } from "../production/readProductionRevision";
import { AutoMovieCliCaptureHost } from "../../capture/AutoMovieCliCaptureHost";
import type { AutoMovieCliCaptureTypes } from "../../capture/AutoMovieCliCaptureTypes";
import type { IWorldRootSeal } from "./IWorldRootSeal";
import type { IWorldRootSealWritten } from "./IWorldRootSealWritten";
import { beginCaptureStage } from "./beginCaptureStage";
import { digestCaptureSource } from "./digestCaptureSource";
import { readVideoPresentation } from "./readVideoPresentation";
import { sealWorldRoot } from "./sealWorldRoot";
import { readCaptureHostOptions } from "./readCaptureHostOptions";
import { readCaptureRetainedFrames } from "./readCaptureRetainedFrames";
import { readCaptureVideoProbe } from "./readCaptureVideoProbe";

/** Dispatch a capture request using the production host. */
export async function runCaptureCommand(
  props: AutoMovieCliCaptureTypes.Props,
): Promise<number> {
  const { root } = props;
  const write: (text: string) => void =
    props.write ??
    ((text: string): void => {
      process.stdout.write(text);
    });
  const observe: AutoMovieCliCaptureHost.Observer | undefined =
    props.env.AUTOMOVIE_CAPTURE_TIMING === "1"
      ? createCaptureTimingObserver()
      : undefined;
  const render: typeof Render = loadProductionDependency<
    typeof Render
  >(root, "@automovie/render");
  const options: ReturnType<typeof readCaptureHostOptions> =
    readCaptureHostOptions(
      render.AutoMovieRenderCapture.readArguments(props.args),
    );
  // Both read modes answer from retained bytes or arithmetic, so neither
  // opens a browser, a decoder or the capture folder.
  if (options.retained !== null)
    return printRetainedFrames(
      write,
      await readCaptureRetainedFrames({
        ...options.retained,
        root,
        render,
      }),
    );
  if (options.review !== null) {
    write(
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
      load: (id: "ffmpeg-static"): FfmpegStaticPath =>
        loadProductionDependency<FfmpegStaticPath>(
          root,
          id,
        ),
    });
    const fileSha256: string = await hashFile(file);
    const probe: ReturnType<typeof readCaptureVideoProbe> =
      readCaptureVideoProbe(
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
        if ((await hashFile(file)) !== fileSha256)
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
      revision: readProductionRevision(root),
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
  write(output);
  return failed.length === 0 ? 0 : 1;
}

/** Report times relative to the capture invocation on the CLI diagnostic stream. */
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

/**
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

/**
 * Print a retained lookup as one JSON line without the PNG bytes, which stay
 * at their recorded file. An unavailable frame is unverified evidence, so it
 * sets status 1 like an undrawn capture cell.
 */
function printRetainedFrames(
  write: (text: string) => void,
  found: AutoMovieCliCaptureTypes.IRetainedFrames,
): number {
  write(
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

/** A retained picture as printed: its address and identity, not its bytes. */
type IPrintedPicture = Omit<AutoMovieCliCaptureTypes.IRetainedPicture, "bytes">;

/** A capture row whose cell was not drawn. */
type FailedCell = IAutoMovieCaptureCellRecord.ICellMetadata &
  IAutoMovieCaptureCellRecord.IFailed;
