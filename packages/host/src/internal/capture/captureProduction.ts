import type {
  IAutoMovieCaptureAdmissionError,
  IAutoMovieCaptureCompleteRecord,
  IAutoMovieCaptureStorage,
  IAutoMovieCaptureVideoSource,
  IAutoMovieConstraintError,
  IAutoMovieInspectionViewError,
  IAutoMovieResult,
  IAutoMovieVideoEncodingError,
} from "@automovie/interface";
import type * as Render from "@automovie/render";
import * as fs from "node:fs/promises";
import * as path from "node:path";

import type { AutoMovieHostCapture } from "../../capture/AutoMovieHostCapture";
import { AutoMovieHostCaptureSession } from "../../capture/AutoMovieHostCaptureSession";
import type { AutoMovieHostFfmpeg } from "../../ffmpeg/AutoMovieHostFfmpeg";
import { FFMPEG_LOG_OPTIONS } from "../ffmpeg/FFMPEG_LOG_OPTIONS";
import { readFfmpegMajor } from "../ffmpeg/readFfmpegMajor";
import { resolveFfmpeg } from "../ffmpeg/resolveFfmpeg";
import { runFfmpeg } from "../ffmpeg/runFfmpeg";
import { stopFfmpegOnAbort } from "../ffmpeg/stopFfmpegOnAbort";
import type { InstalledFileHash } from "../file/InstalledFileHash";
import { createInstalledFileHash } from "../file/createInstalledFileHash";
import { hashPresent } from "../file/hashPresent";
import { parseJsonFile } from "../file/parseJsonFile";
import { PAGE_BACKEND_DEFAULT } from "../page/PAGE_BACKEND_DEFAULT";
import { PAGE_TIMEOUT_DEFAULT } from "../page/PAGE_TIMEOUT_DEFAULT";
import { createCaptureSdkReader } from "../production/imports/createCaptureSdkReader";
import { loadProductionDependency } from "../production/imports/loadProductionDependency";
import { PRODUCTION_FILES } from "../production/layout/PRODUCTION_FILES";
import { readProductionRevision } from "../production/readProductionRevision";
import type { IWorldRootSeal } from "./IWorldRootSeal";
import type { IWorldRootSealWritten } from "./IWorldRootSealWritten";
import { assertDeclaredCaptureRecord } from "./assertDeclaredCaptureRecord";
import { beginCaptureStage } from "./beginCaptureStage";
import { captureRecordPath } from "./captureRecordPath";
import { digestCaptureSource } from "./digestCaptureSource";
import { probeCaptureVideo } from "./probeCaptureVideo";
import { readVideoPresentation } from "./readVideoPresentation";
import { resolveCaptureFolder } from "./resolveCaptureFolder";
import { sealWorldRoot } from "./sealWorldRoot";

/** Dispatch a capture request using the production host. */
export async function captureProduction(
  props: AutoMovieHostCapture.IInput,
): Promise<
  IAutoMovieResult<
    AutoMovieHostCapture.IOutput,
    | IAutoMovieCaptureAdmissionError
    | IAutoMovieConstraintError
    | IAutoMovieInspectionViewError
    | IAutoMovieVideoEncodingError,
    AutoMovieHostCapture.IOutput | null
  >
> {
  const { root, signal }: AutoMovieHostCapture.IInput = props;
  const { source, observe, request }: AutoMovieHostCapture.IInput = props;
  const options =
    source.type === "draw"
      ? {
          ...source,
          out: props.out ?? null,
          props: source.props ?? null,
          worldRoot: source.worldRoot ?? null,
          resume: source.resume ?? false,
          timeout: source.timeout ?? PAGE_TIMEOUT_DEFAULT,
          backend: source.backend ?? PAGE_BACKEND_DEFAULT,
        }
      : {
          type: "video" as const,
          out: props.out ?? null,
          worldRoot: null,
          file: source.file,
        };

  function admitFolder(folder: string): void {
    if (props.expectedRecord !== undefined)
      assertDeclaredCaptureRecord(
        props.expectedRecord,
        captureRecordPath(folder, request.round),
      );
  }
  if (options.out !== null && props.expectedRecord !== undefined)
    admitFolder(path.resolve(root, options.out));

  let recordText: string | undefined;
  // Render records a cell that could not be drawn and goes on, but rejects when
  // the folder does. So the folder refuses after an abort, which leaves the
  // record at `running` and the resume journal in place, rather than a complete
  // record of cells that the abort broke off.
  const storage: IAutoMovieCaptureStorage = {
    ...fs,
    writeFile: async (
      file: string,
      data: Uint8Array | string,
    ): Promise<void> => {
      signal?.throwIfAborted();
      await fs.writeFile(file, data);
      if (
        typeof data === "string" &&
        path.basename(file) === PRODUCTION_FILES.record
      )
        recordText = data;
    },
    rm: async (
      file: string,
      removal: IAutoMovieCaptureStorage.IRemoveOptions,
    ): Promise<void> => {
      signal?.throwIfAborted();
      await fs.rm(file, removal);
    },
  };

  let record: IAutoMovieCaptureCompleteRecord;
  let origin: AutoMovieHostCapture.IOutput["source"];
  let result: IAutoMovieResult<
    IAutoMovieCaptureCompleteRecord,
    | IAutoMovieCaptureAdmissionError
    | IAutoMovieConstraintError
    | IAutoMovieInspectionViewError
    | IAutoMovieVideoEncodingError,
    IAutoMovieCaptureCompleteRecord | null
  >;
  let folder: string;
  let sealed: IWorldRootSealWritten | undefined;
  let drawn: (() => void) | undefined;
  let reused: number = 0;
  if (options.type === "video") {
    const render: typeof Render = loadProductionDependency(
      root,
      "@automovie/render",
    );
    // A video file: probe it, then capture its own frames.
    const file: string = path.resolve(root, options.file);
    const name: string = request.subject ?? path.parse(file).name;
    folder = resolveCaptureFolder(root, options.out, name);
    if (options.out === null) admitFolder(folder);
    const ffmpeg: string = resolveFfmpeg({
      env: props.env,
      load: (id: "ffmpeg-static"): string | null =>
        loadProductionDependency<string | null>(root, id),
    });
    const hash: InstalledFileHash = createInstalledFileHash();
    const fileSha256: string = await hashPresent(hash, file);
    const run: AutoMovieHostFfmpeg.IRun = stopFfmpegOnAbort(runFfmpeg, signal);
    const probe: AutoMovieHostCapture.IVideoProbe = await probeCaptureVideo(
      ffmpeg,
      file,
      run,
    );
    result = await render.AutoMovieRenderCapture.runVideo({
      file,
      subject: { name, ...probe },
      streamIndex: probe.streamIndex,
      ffmpegMajor: await readFfmpegMajor(ffmpeg, run),
      request,
      storage,
      root: folder,
      run: async (args: readonly string[]): Promise<void> => {
        await run(ffmpeg, [...FFMPEG_LOG_OPTIONS, ...args]);
      },
      extract: async (
        args: readonly string[],
        frames: readonly number[],
        clock: string,
      ): Promise<IAutoMovieCaptureVideoSource.IPresentation> => {
        await run(ffmpeg, [...FFMPEG_LOG_OPTIONS, ...args]);
        if ((await hashPresent(hash, file)) !== fileSha256)
          throw new Error(
            `Video ${file} changed during capture. Run the capture again.`,
          );
        return readVideoPresentation(
          await fs.readFile(clock, "utf8"),
          probe.streamIndex,
          fileSha256,
          frames,
        );
      },
      revision: readProductionRevision(root),
    });
    if (!result.success && result.value === null)
      return { ...result, value: null };
    record = result.value!;
    origin = { type: "video", ffmpeg };
  } else {
    const module: string = options.module;
    // A drawn subject, through the draw page in headless Chromium.
    drawn = beginCaptureStage(observe, "capture-command");
    const sdkIdentity = createCaptureSdkReader(root);
    const host: AutoMovieHostCaptureSession =
      await AutoMovieHostCaptureSession.open({
        root,
        module,
        backend: options.backend,
        timeout: options.timeout,
        ...(options.supersample === undefined
          ? {}
          : { supersample: options.supersample }),
        reuseArchives: true,
        sdkIdentity,
        env: props.env,
        ...(observe === undefined ? {} : { observe }),
        ...(signal === undefined ? {} : { signal }),
      });
    let seal: IWorldRootSeal | null = null;
    let drawnResult: typeof result | undefined;
    let drawnRecord: IAutoMovieCaptureCompleteRecord | undefined;
    let earlyFailure:
      | IAutoMovieResult<
          AutoMovieHostCapture.IOutput,
          | IAutoMovieCaptureAdmissionError
          | IAutoMovieConstraintError
          | IAutoMovieInspectionViewError
          | IAutoMovieVideoEncodingError,
          AutoMovieHostCapture.IOutput | null
        >
      | undefined;
    let primary: unknown;
    let hasPrimary: boolean = false;
    let closeError: unknown;
    let hasCloseError: boolean = false;
    try {
      const propsBytes: Buffer | undefined = options.props === null
        ? undefined
        : await fs.readFile(path.resolve(root, options.props));
      const propsName: string | undefined = options.props === null
        ? undefined
        : path
            .relative(root, path.resolve(root, options.props))
            .split(path.sep)
            .join("/");
      seal =
        options.worldRoot === null
          ? null
          : await sealWorldRoot(
              root,
              [module, ...(options.props === null ? [] : [options.props])],
              options.worldRoot,
              propsBytes === undefined || propsName === undefined
                ? undefined
                : new Map<string, Uint8Array>([[propsName, propsBytes]]),
            );
      // Every drawn capture journals its stills, so one interrupted without
      // --resume can still be resumed; only a provable source journals.
      const digested: (() => void) | undefined = beginCaptureStage(
        observe,
        "source-digest",
      );
      const source: string | null = await digestCaptureSource({
        ...(propsBytes === undefined ? {} : { propsBytes }),
        root,
        module,
        props: options.props,
        backend: host.backend,
        sdkIdentity,
      });
      digested?.();
      drawnResult = await host.capture({
        request,
        resume: {
          source,
          reuse: options.resume,
          reused: (): void => {
            reused++;
          },
        },
        props:
          options.props === null
            ? null
            : parseJsonFile(
                propsBytes!.toString("utf8"),
                options.props,
              ),
        ...(options.out === null ? { admitFolder } : { out: options.out }),
        storage,
        // The record stores the section as an open JSON object.
        ...(seal === null
          ? {}
          : { section: { worldRoot: seal.section.worldRoot } }),
      });
      if (!drawnResult.success && drawnResult.value === null)
        earlyFailure = { ...drawnResult, value: null };
      else drawnRecord = drawnResult.value!;
    } catch (error) {
      primary = error;
      hasPrimary = true;
    } finally {
      try {
        await host.close();
      } catch (error) {
        closeError = error;
        hasCloseError = true;
      }
    }
    if (hasPrimary) {
      if (hasCloseError)
        throw new AggregateError(
          [primary, closeError],
          "Capture and host cleanup failed.",
          { cause: primary },
        );
      throw primary;
    }
    if (hasCloseError) throw closeError;
    if (earlyFailure !== undefined) return earlyFailure;
    result = drawnResult!;
    record = drawnRecord!;

    folder = resolveCaptureFolder(root, options.out, record.subject.name);
    if (seal !== null) {
      if (recordText === undefined)
        throw new Error("The capture completed without writing its record.");
      sealed = await seal.finish(
        captureRecordPath(folder, request.round),
        recordText,
      );
    }
    origin = {
      type: "draw",
      backend: host.backend,
      ...(options.resume ? { reused } : {}),
      ...(sealed === undefined ? {} : { seal: sealed }),
    };
  }
  if (props.recorded !== undefined) {
    if (recordText === undefined)
      throw new Error("The capture completed without writing its record.");
    props.recorded(captureRecordPath(folder, request.round), recordText);
  }
  drawn?.();
  return { ...result, value: { record, folder, source: origin } };
}
