import type { AutoMovieGeometryCaptureRecord } from "@automovie/geometry";
import type {
  IAutoMovieCapturePlanRequest,
  IAutoMovieDeliveryContentAudit,
  IAutoMovieResult,
  IAutoMovieRetainedFrameError,
} from "@automovie/interface";
import * as fs from "node:fs/promises";
import * as path from "node:path";

import type { AutoMovieHostCapture } from "../../capture/AutoMovieHostCapture";
import { hashBytes } from "../file/hashBytes";
import { parseJsonFile } from "../file/parseJsonFile";
import { loadProductionDependency } from "../production/imports/loadProductionDependency";

/** Read a recorded capture using its retained documents. */
export async function readCaptureRetainedFrames(
  props: AutoMovieHostCapture.IReadRetainedFramesProps,
): Promise<
  readonly IAutoMovieResult<
    AutoMovieHostCapture.IRetainedFrameValue,
    IAutoMovieRetainedFrameError
  >[]
> {
  const {
    fromFrame, endFrame, root, record, recordSha256, subject, view, pass,
    render: requestedRender,
  }: AutoMovieHostCapture.IReadRetainedFramesProps = props;
  // Bind the requested projection or stream before the first asynchronous read.
  const source: AutoMovieHostCapture.IRetainedSource = { ...props.source };
  const { AutoMovieGeometryCaptureRecord } = await import(
    "@automovie/geometry"
  );
  if (fromFrame < 0 || endFrame <= fromFrame)
    throw new Error("Retained capture needs a nonempty native frame range.");
  if (source.type === "drawn") {
    if (source.projectionKey.length === 0)
      throw new Error(
        "A retained drawn capture needs an exact projection key.",
      );
  } else if (source.streamIndex < 0)
    throw new Error(
      "A retained video capture needs a nonnegative stream index.",
    );
  const recordFile: string = path.resolve(root, record);
  const recordBytes: Buffer = await fs.readFile(recordFile);
  if (hashBytes(recordBytes) !== recordSha256)
    throw new Error(
      `Capture record ${recordFile} does not match its expected SHA-256.`,
    );
  const value: unknown = parseJsonFile(
    recordBytes.toString("utf8"),
    recordFile,
  );
  const stored: AutoMovieGeometryCaptureRecord.IRetainedFrames | null =
    AutoMovieGeometryCaptureRecord.retainedFrames(value);
  if (stored === null || stored.subject !== subject)
    throw new Error(
      `Capture record ${recordFile} does not describe the complete subject ${subject}.`,
    );

  const checkedClock: ReadonlyMap<
    number,
    IAutoMovieDeliveryContentAudit.ITimestamp
  > | null = source.type === "video" ? videoClock(stored.source, source) : null;
  if (source.type === "drawn" && stored.source.type !== "drawn")
    throw new Error(
      "A decoded file capture cannot qualify as a drawn camera projection.",
    );
  const render: AutoMovieHostCapture.IRetainedRender | null =
    source.type === "drawn"
      ? (requestedRender ??
        loadProductionDependency<AutoMovieHostCapture.IRetainedRender>(
          root,
          "@automovie/render",
        ))
      : null;
  const cameras: AutoMovieHostCapture.IRetainedProjectionKeys | null =
    render?.AutoMovieRenderInspectionCamera ?? null;
  const inspection: string =
    render === null ? "" : recordedInspection(render, value, recordFile);
  const byFrame: Map<number, AutoMovieGeometryCaptureRecord.IRetainedStill[]> =
    new Map();
  // Stills that one camera drew record it in one text, whose key is made once.
  const projections: Map<string | null, string | null> = new Map();
  for (const row of stored.stills) {
    const index: number | null = row.time.frame;
    if (
      index === null ||
      index < fromFrame ||
      index >= endFrame ||
      row.view !== view ||
      row.pass !== pass
    )
      continue;
    if (source.type === "drawn") {
      if (cameras === null) continue;
      let projection: string | null | undefined = projections.get(row.camera);
      if (projection === undefined) {
        projection = cameras.recordedProjectionKey(row.camera);
        projections.set(row.camera, projection);
      }
      if (projection !== source.projectionKey) continue;
    }
    const rows: AutoMovieGeometryCaptureRecord.IRetainedStill[] =
      byFrame.get(index) ?? [];
    rows.push(row);
    byFrame.set(index, rows);
  }
  const frames: IAutoMovieResult<
    AutoMovieHostCapture.IRetainedFrameValue,
    IAutoMovieRetainedFrameError
  >[] = [];
  const directory: string = path.dirname(recordFile);
  for (let frame: number = fromFrame; frame < endFrame; ++frame)
    frames.push(
      await readPicture(
        directory,
        frame,
        byFrame.get(frame) ?? [],
        checkedClock,
        inspection,
      ),
    );
  return frames;
}

function videoClock(
  stored: AutoMovieGeometryCaptureRecord.IRetainedSource,
  source: AutoMovieHostCapture.IVideoSource,
): ReadonlyMap<number, IAutoMovieDeliveryContentAudit.ITimestamp> {
  const clock: AutoMovieGeometryCaptureRecord.IRetainedVideoClock | undefined =
    stored.type === "video" ? stored.clock : undefined;
  const retained:
    | AutoMovieGeometryCaptureRecord.IRetainedVideoClock["value"]
    | undefined = clock?.value;
  if (retained?.type === "unusable" && retained.reason === "invalid-frame")
    throw new Error(
      "The retained decoder clock contains an invalid or duplicate native frame.",
    );
  if (
    retained?.type !== "exact" ||
    retained.fileSha256 !== source.fileSha256 ||
    retained.streamIndex !== source.streamIndex
  )
    throw new Error(
      "The retained record has no exact decoder clock for the expected file and stream.",
    );
  return retained.times;
}

/**
 * Report the inspection that changed the still's pixels besides its pass, as
 * Render writes it. A delivery-mode draw returns empty text.
 */
function recordedInspection(
  render: AutoMovieHostCapture.IRetainedRender,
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
    render.AutoMovieRenderCapture.formatPlanInspection(request),
  ).toString();
}

async function readPicture(
  directory: string,
  frame: number,
  rows: readonly AutoMovieGeometryCaptureRecord.IRetainedStill[],
  clock: ReadonlyMap<number, IAutoMovieDeliveryContentAudit.ITimestamp> | null,
  inspection: string,
): Promise<
  IAutoMovieResult<
    AutoMovieHostCapture.IRetainedFrameValue,
    IAutoMovieRetainedFrameError
  >
> {
  function unavailable(
    reason: string,
  ): IAutoMovieResult.IFailure<
    AutoMovieHostCapture.IRetainedFrameValue,
    IAutoMovieRetainedFrameError
  > {
    return {
      success: false,
      value: { frame, picture: null },
      errors: [
        {
          domain: "inspection",
          kind: "retained-frame",
          severity: "error",
          path: `frames[${frame}]`,
          value: frame,
          expected: "One checked PNG at the requested frame address",
          reason,
          fix: "Select the recorded view, pass and source or capture this frame again",
        },
      ],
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
  const row: AutoMovieGeometryCaptureRecord.IRetainedStill = rows[0]!;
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
  if (hashBytes(bytes) !== row.fileSha256)
    return unavailable("The stored PNG does not match its byte digest.");
  return {
    success: true,
    value: {
      frame,
      picture: {
        file,
        fileSha256: row.fileSha256,
        inspection,
        ...(presentation === undefined ? {} : { presentation }),
      },
    },
  };
}
