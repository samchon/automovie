import type {
  IAutoMovieCaptureCellComparison,
  IAutoMovieCaptureCellRecord,
  IAutoMovieCaptureCompleteRecord,
  IAutoMovieCaptureFindingDiff,
  IAutoMovieCapturePlanRequest,
  IAutoMovieCaptureStorage,
  IAutoMovieCaptureVideoSource,
} from "@automovie/interface";
import type * as Render from "@automovie/render";
import * as fs from "node:fs/promises";
import * as path from "node:path";

import type { AutoMovieFfmpegStaticPath } from "../../ffmpeg/internal/AutoMovieFfmpegStaticPath";
import { resolveFfmpeg } from "../../ffmpeg/internal/resolveFfmpeg";
import { runFfmpeg } from "../../ffmpeg/internal/runFfmpeg";
import { hashFileContents } from "../../file/internal/hashFileContents";
import { loadProductionModule } from "../../production/internal/loadProductionModule";
import { readRevisionImplementation } from "../../production/internal/readRevisionImplementation";
import { AutoMovieCliCaptureHost } from "../AutoMovieCliCaptureHost";
import type { AutoMovieCliCaptureTypes } from "../AutoMovieCliCaptureTypes";
import { digestCaptureSource } from "./digestCaptureSource";
import { readCaptureHostOptions } from "./readCaptureHostOptions";
import { readRetainedFrames } from "./readRetainedFrames";
import { readVideoPresentation } from "./readVideoPresentation";
import { readVideoProbeImplementation } from "./readVideoProbeImplementation";
import { sealWorldRoot } from "./sealWorldRoot";

/*
 * Run `automovie capture` in a production: read the options through the request
 * grammar, capture a subject drawn by the draw page or a video file's own
 * frames, print what was written, and resolve to the exit status.
 *
 * Options are read by `readCaptureArguments` and split by
 * `readCaptureHostOptions`; the rest is the request
 * `parseCapturePlanRequest` reads, so the command takes exactly the
 * keys of a page's address. With `--module` the subject is drawn through
 * `AutoMovieCliCaptureHost`, its module called with the JSON of `--props` when
 * given; with `--file` the file is probed by FFmpeg and captured by
 * `runVideoCapture`, its subject named by `subject` or the file's
 * name. Both write into `--out`, or `media/capture/<subject>`. A drawn capture
 * in a git checkout journals its stills under the source `digestCaptureSource`
 * gives, and with `--resume` reuses those an interrupted run proved and prints
 * how many.
 *
 * It prints the folder and how many cells were drawn, the backend, every sheet,
 * every cell not drawn with its cause, each unmatched or changed comparison
 * entry, and the comparison's finding outcome with each fixed, new, worse or
 * unmatched finding. The finding outcome does not change the status: the status
 * is 1 when any cell was not drawn, because an undrawn cell is unverified
 * evidence, and 0 otherwise; a refusal throws to `run`, which prints it.
 */
export async function captureProduction(
  props: AutoMovieCliCaptureTypes.Props,
): Promise<number> {
  const { root } = props;
  const render: typeof Render = loadProductionModule<typeof Render>(
    root,
    "@automovie/render",
  );
  const options: ReturnType<typeof readCaptureHostOptions> =
    readCaptureHostOptions(
      render.AutoMovieRenderCapture.readArguments(props.args),
    );
  // Both read modes answer from retained bytes or arithmetic, so neither
  // opens a browser, a decoder or the capture folder.
  if (options.retained !== null)
    return printRetainedFrames(
      await readRetainedFrames({ ...options.retained, root, render }),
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
  let sealed: sealWorldRoot.IWritten | undefined;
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
        loadProductionModule<AutoMovieFfmpegStaticPath>(root, id),
    });
    const fileSha256: string = await hashFileContents(file);
    const probe: ReturnType<typeof readVideoProbeImplementation> =
      readVideoProbeImplementation(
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
      ): Promise<IAutoMovieCaptureVideoSource.Presentation> => {
        const log: string = await runFfmpeg(ffmpeg, args);
        if ((await hashFileContents(file)) !== fileSha256)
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
      revision: readRevisionImplementation(root),
    });
    backend = `ffmpeg ${ffmpeg}`;
  } else if (module !== null) {
    // A drawn subject, through the draw page in headless Chromium.
    const host: AutoMovieCliCaptureHost = await AutoMovieCliCaptureHost.open({
      root,
      module,
      backend: options.backend,
      timeout: options.timeout,
      env: props.env,
    });
    const seal: sealWorldRoot.ISeal | null =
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
      const source: string | null = await digestCaptureSource({
        root,
        module,
        props: options.props,
        backend: host.backend,
      });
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
              ? [`unmatched ${entry.current ?? entry.earlier}: ${entry.cause}`]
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
  if (props.write === undefined) process.stdout.write(output);
  else props.write(output);
  return failed.length === 0 ? 0 : 1;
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
