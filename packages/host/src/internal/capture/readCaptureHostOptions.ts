import type { AutoMovieRenderCapture } from "@automovie/render";

import type { AutoMovieHostCapture } from "../../capture/AutoMovieHostCapture";
import type { IHostMode } from "../command/IHostMode";
import { assertHostMode } from "../command/assertHostMode";
import { readHostOption } from "../command/readHostOption";
import type { IPageHostOptions } from "../page/IPageHostOptions";
import { readPageBackend } from "../page/readPageBackend";
import { readPageTimeout } from "../page/readPageTimeout";
import { readSupersample } from "../page/readSupersample";
import { splitPageHostOptions } from "../page/splitPageHostOptions";
import { CAPTURE_MODES } from "./CAPTURE_MODES";
import { CAPTURE_OPTIONS } from "./CAPTURE_OPTIONS";
import type { ICaptureCommandOptions } from "./ICaptureCommandOptions";

/**
 * Admit capture host options and retain the capture request.
 *
 * Exactly one mode is selected, and it refuses every option whose record does
 * not name it, so no option is dropped unread.
 *
 * @param values The command line, `--<name>` keys without their dashes.
 * @returns The host options and the capture request the page reads.
 * @throws For a missing or conflicting mode, an option the mode does not read
 *   or a malformed value.
 */
export function readCaptureHostOptions(
  values: ReadonlyMap<string, string>,
): ICaptureCommandOptions {
  const { taken, request }: IPageHostOptions = splitPageHostOptions(
    values,
    CAPTURE_OPTIONS,
    "Capture",
  );
  const selected: readonly IHostMode[] = Object.entries(CAPTURE_MODES)
    .filter(([name]: [string, IHostMode]): boolean => taken.has(name))
    .map(([, mode]: [string, IHostMode]): IHostMode => mode);
  const [mode]: readonly IHostMode[] = selected;
  if (mode === undefined || selected.length > 1)
    throw new Error(
      `Capture takes exactly one of ${nameModes(Object.values(CAPTURE_MODES), ", ")}, found ${mode === undefined ? "none" : nameModes(selected, " and ")}`,
    );
  assertHostMode("Capture", mode, CAPTURE_OPTIONS, values.keys());
  const worldRoot: AutoMovieHostCapture.IWorldRootQuery | null = readWorldRoot(
    taken.get("world-root"),
    taken.get("world"),
  );
  const limit: string | undefined = taken.get("limit");
  const count: number | null = limit === undefined ? null : whole(limit, "limit");
  if (count !== null && count < 1)
    throw new Error(`Capture --limit "${limit}" is not a number of 1 or more`);
  return {
    module: taken.get("module") ?? null,
    file: taken.get("file") ?? null,
    props: taken.get("props") ?? null,
    out: taken.get("out") ?? null,
    worldRoot,
    resume: taken.has("resume"),
    backend: readPageBackend(taken.get("backend"), "Capture"),
    timeout: readPageTimeout(taken.get("timeout-ms"), "Capture"),
    ...readSupersample(taken.get("supersample")),
    retained:
      mode === CAPTURE_MODES.retained ? readRetained(taken, request) : null,
    limit: count,
    review: mode === CAPTURE_MODES["review-rate"] ? readReview(taken) : null,
    request,
  };
}

/** The modes' names in one phrase. */
function nameModes(modes: readonly IHostMode[], separator: string): string {
  return modes.map((mode: IHostMode): string => mode.name).join(separator);
}

/** The lookup options, decoded from argv text. */
function readRetained(
  taken: ReadonlyMap<string, string>,
  request: ReadonlyMap<string, string>,
): Omit<AutoMovieHostCapture.IReadRetainedFramesProps, "root" | "render"> {
  const record: string = taken.get("retained")!;
  const recordSha256: string = required(taken, "record-sha256", "--retained");
  const [fromFrame, endFrame]: [number, number] = wholePair(
    required(taken, "frames", "--retained"),
    "frames",
  );
  const subject: string | undefined = request.get("subject");
  if (subject === undefined)
    throw new Error(
      "Capture --retained needs --subject <name>, the record's subject",
    );
  const projectionKey: string | undefined = taken.get("projection-key");
  const videoSha256: string | undefined = taken.get("video-sha256");
  const stream: string | undefined = taken.get("stream");
  if ((projectionKey === undefined) === (videoSha256 === undefined))
    throw new Error(
      "Capture --retained needs --projection-key for a drawn record or --video-sha256 for a decoded one",
    );
  if ((videoSha256 === undefined) !== (stream === undefined))
    throw new Error("Capture --video-sha256 and --stream go together");
  return {
    record,
    recordSha256,
    subject,
    view: taken.get("view") ?? (projectionKey === undefined ? "file" : "film"),
    pass: readHostOption(taken.get("pass"), CAPTURE_OPTIONS, "pass"),
    fromFrame,
    endFrame,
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

/** The review planning options, decoded from argv text. */
function readReview(
  taken: ReadonlyMap<string, string>,
): AutoMovieRenderCapture.INativeReviewFramePlanProps {
  const rate: string = taken.get("review-rate")!;
  const parts: string[] = rate.split("/");
  if (parts.length > 2)
    throw new Error(`Capture --review-rate "${rate}" is not <n> or <n>/<d>`);
  const [numerator, denominator = "1"]: string[] = parts;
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

/** The sealed root as `<role>=<path>`; the path's first name is its entity. */
function readWorldRoot(
  text: string | undefined,
  frame: string | undefined,
): AutoMovieHostCapture.IWorldRootQuery | null {
  if (text === undefined) {
    if (frame !== undefined)
      throw new Error("Capture --world needs --world-root <role>=<path>");
    return null;
  }
  if (frame === undefined || frame === "")
    throw new Error(
      "Capture --world-root needs --world <name>, the frame of the set that both takes stand in",
    );
  const split: number = text.indexOf("=");
  if (split <= 0 || split === text.length - 1)
    throw new Error(`Capture --world-root "${text}" is not <role>=<path>`);
  return {
    role: text.slice(0, split),
    path: text.slice(split + 1),
    frame,
  };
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

/** Argv carries digits only; anything else is not a frame address or count. */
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
