import { readPageBackend } from "../../page/internal/readPageBackend";
import { readPageTimeout } from "../../page/internal/readPageTimeout";
import { splitPageHostOptions } from "../../page/internal/splitPageHostOptions";
import type { AutoMovieCliCaptureTypes } from "../AutoMovieCliCaptureTypes";
import { AUTOMOVIE_CAPTURE_OPTIONS } from "./AUTOMOVIE_CAPTURE_OPTIONS";

/*
 * Split the options of `automovie capture` into the host's own,
 * `AUTOMOVIE_CAPTURE_OPTIONS`, and the capture request's, which
 * `parseCapturePlanRequest` reads.
 *
 * | Option                        | Meaning                                                                                                             | Absent                    |
 * | ----------------------------- | ------------------------------------------------------------------------------------------------------------------- | ------------------------- |
 * | `--module <file>`             | The subject module whose `subjects` the draw page offers                                                            | Required unless `--file`  |
 * | `--file <video>`              | An encoded video file captured from its own frames instead of a drawn subject                                       | A drawn subject           |
 * | `--props <file>`              | A JSON file whose value the module's `subjects` is called with, for subjects built from data a host computes        | `null`                    |
 * | `--out <folder>`              | The capture's root folder                                                                                           | `media/capture/<subject>` |
 * | `--backend <software\|gpu>`   | How the browser draws                                                                                               | `software`                |
 * | `--timeout-ms <milliseconds>` | Per-call budget for page navigation, draw-function readiness, subject creation and drawing. Integer 1 to 2147483647 | `120000`                  |
 * | `--world-root <role>=<path>`  | Seal a drawn capture's inputs so a retained comparison can read the role's root at `path`; also select it with `trail` | No seal                   |
 * | `--retained <record>`         | Open recorded native stills of a complete capture instead of capturing                                              | Capture                   |
 * | `--record-sha256 <hex>`       | SHA-256 of the retained record's bytes                                                                              | Required with `--retained`|
 * | `--frames <first>:<end>`      | Native frames to open, the end excluded                                                                             | Required with `--retained`|
 * | `--limit <count>`             | Most frames one lookup returns, 1 to 256                                                                            | `32`                      |
 * | `--view <view>` `--pass <p>`  | The recorded view and pass of the stills                                                                            | `film` or `file`, `beauty`|
 * | `--projection-key <key>`      | Exact camera projection of a drawn record                                                                           | A video record            |
 * | `--video-sha256 <hex>`        | SHA-256 of a decoded record's video, with `--stream <index>`                                                        | A drawn record            |
 * | `--review-rate <n>[/<d>]`     | Plan native review frames on this exact frame rate instead of capturing                                             | Capture                   |
 * | `--review-frames <a>:<b>`     | First and last native review frames, both included                                                                  | Required with the rate    |
 * | `--decisive <a>:<b>,...`      | Inclusive native intervals reviewed at every frame                                                                  | None                      |
 * | `--resume`                    | Reuse the proven stills an interrupted drawn capture of the same plan and source left                               | Draw every cell           |
 *
 * Every other option is left for the request reader, which refuses one it does
 * not know. The request's `subject` names the retained record's subject. It
 * throws for an empty value of any host option, a backend that is not
 * `software` or `gpu`, a mode combined with another, a capture without
 * `--module` or `--file`, a frame range or rate that is not written in whole
 * numbers, and `--resume` given a value or without `--module`.
 */
export function readCaptureHostOptions(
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
  const retained: AutoMovieCliCaptureTypes.IRetainedQuery | null = readRetained(
    taken,
    request,
  );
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
