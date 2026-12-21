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
import { resolveFfmpeg } from "../ffmpeg/resolveFfmpeg";
import { runFfmpeg } from "../ffmpeg/runFfmpeg";
import { hashFile } from "../file/hashFile";
import { parseJsonFile } from "../file/parseJsonFile";
import { loadProductionDependency } from "../production/imports/loadProductionDependency";
import { createCaptureSdkReader } from "../production/imports/createCaptureSdkReader";
import { readProductionRevision } from "../production/readProductionRevision";
import type { IWorldRootSeal } from "./IWorldRootSeal";
import type { IWorldRootSealWritten } from "./IWorldRootSealWritten";
import { assertDeclaredCaptureRecord } from "./assertDeclaredCaptureRecord";
import { beginCaptureStage } from "./beginCaptureStage";
import { captureRecordPath } from "./captureRecordPath";
import { digestCaptureSource } from "./digestCaptureSource";
import { readCaptureVideoProbe } from "./readCaptureVideoProbe";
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
  const { root }: AutoMovieHostCapture.IInput = props;
  const { source, observe, request }: AutoMovieHostCapture.IInput = props;
  const options =
    source.type === "draw"
      ? {
          ...source,
          out: props.out ?? null,
          props: source.props ?? null,
          worldRoot: source.worldRoot ?? null,
          resume: source.resume ?? false,
          timeout: source.timeout ?? 120000,
          backend: source.backend ?? "gpu",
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
  // A world-root seal digests the record text, so it keeps that text too.
  const storage: IAutoMovieCaptureStorage =
    props.recorded === undefined && options.worldRoot === null
      ? fs
      : {
          ...fs,
          writeFile: async (
            file: string,
            data: Uint8Array | string,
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
    const fileSha256: string = await hashFile(file);
    const probe: AutoMovieHostCapture.IVideoProbe = readCaptureVideoProbe(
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
    result = await render.AutoMovieRenderCapture.runVideo({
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
        reuseSkinArchives: true,
        sdkIdentity,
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
        sdkIdentity,
      });
      digested?.();
      if (options.resume && source === null)
        throw new Error(
          "Capture --resume needs the production in a git checkout, which proves the source each still was drawn from",
        );
      result = await host.capture({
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
            : parseJsonFile(
                await fs.readFile(path.resolve(root, options.props), "utf8"),
                options.props,
              ),
        ...(options.out === null ? { admitFolder } : { out: options.out }),
        storage,
        // The record stores the section as an open JSON object.
        ...(seal === null
          ? {}
          : { section: { worldRoot: seal.section.worldRoot } }),
      });
      if (!result.success && result.value === null)
        return { ...result, value: null };
      record = result.value!;
    } finally {
      await host.close();
    }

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
