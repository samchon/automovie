import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieDeliveryContentAudit,
  IAutoMovieFilmFrameClock,
  IAutoMovieProductionFrameRate,
} from "@automovie/interface";

import { readFfmpegText } from "../ffmpeg/readFfmpegText";
import { DELIVERY_VIDEO_DETECTORS } from "./DELIVERY_VIDEO_DETECTORS";
import type { IDeliveryDecode } from "./IDeliveryDecode";
import type { IDeliveryVideoDetector } from "./IDeliveryVideoDetector";
import type { IDeliveryVideoFrame } from "./IDeliveryVideoFrame";
import type { IDeliveryVideoLog } from "./IDeliveryVideoLog";
import type { IDeliveryVideoMarker } from "./IDeliveryVideoMarker";
import { createUnlistedAudio } from "./createUnlistedAudio";
import { isDeliveryRatio } from "./isDeliveryRatio";
import { readDeliveryVideoMarkers } from "./readDeliveryVideoMarkers";

/**
 * Parse native decode records as they arrive. Retain the frame clocks
 * needed to resolve later detector events and skip unrelated diagnostic text.
 *
 * @param detectors The detectors whose transitions the decode prints.
 */
export function createDeliveryVideoLog(
  sharedClock?: IAutoMovieFilmFrameClock,
  detectors: readonly IDeliveryVideoDetector[] = DELIVERY_VIDEO_DETECTORS,
): IDeliveryVideoLog {
  const transitions: Map<
    string,
    Pick<IDeliveryVideoMarker, "detector" | "edge">
  > = new Map();
  for (const detector of detectors) {
    transitions.set(detector.start, { detector, edge: "start" });
    transitions.set(detector.end, { detector, edge: "end" });
  }
  let videoIndex: number | undefined;
  const audioIndices: number[] = [];
  const listing: string[] = [];
  let listingInput: boolean = false;
  let inputListed: boolean = false;
  let timeBase: IAutoMovieDeliveryContentAudit.Ratio | undefined;
  let carrier: number | undefined;
  let malformed: boolean = false;
  const frames: IDeliveryVideoFrame[] = [];
  const markers: IDeliveryVideoMarker[] = [];

  // Detector markers refer back to the printed time, including its exact
  // precision. V8 may back a regex capture with the entire stderr chunk.
  function retainTime(text: string): string {
    return Buffer.from(text, "utf8").toString("utf8");
  }

  function push(text: string): void {
    const line: string = readFfmpegText(text);
    if (line.startsWith("Input #0,")) listingInput = true;
    if (listingInput) {
      listing.push(line);
      if (line === "Stream mapping:") {
        listingInput = false;
        inputListed = true;
      }
      const match: RegExpExecArray | null = STREAM_LINE_RE.exec(line);
      if (match !== null) {
        const index: number = Number(match[1]);
        if (match[2] === "Video") videoIndex ??= index;
        if (match[2] === "Audio") audioIndices.push(index);
      }
    }

    if (line.startsWith("[Parsed_showinfo_")) {
      const video: string | undefined = SHOWINFO_PREFIX_RE.exec(line)?.[1];
      if (video === undefined) return;
      if (video.startsWith("n:")) {
        const row: RegExpExecArray | null = SHOWINFO_ROW_RE.exec(video);
        const index: number = Number(row?.[1]);
        const pts: number = Number(row?.[2]);
        const ptsTime: string | undefined = row?.[3];
        const duration: number = Number(row?.[4]);
        if (
          ptsTime === undefined ||
          !Number.isSafeInteger(index) ||
          !Number.isSafeInteger(pts) ||
          !Number.isSafeInteger(duration) ||
          !Number.isSafeInteger(pts + duration) ||
          duration < 1
        )
          malformed = true;
        else frames.push({ index, pts, ptsTime: retainTime(ptsTime), duration });
      } else {
        const clock: RegExpExecArray | null = TIMEBASE_CONFIG_RE.exec(video);
        if (clock !== null) {
          if (timeBase !== undefined) malformed = true;
          timeBase = [Number(clock[1]), Number(clock[2])];
        }
      }
      return;
    }

    if (!line.startsWith("[Parsed_metadata_")) return;
    const metadata: string | undefined = METADATA_PREFIX_RE.exec(line)?.[1];
    if (metadata === undefined) return;
    if (metadata.startsWith("frame:")) {
      const row: RegExpExecArray | null = METADATA_FRAME_RE.exec(metadata);
      carrier = row === null ? undefined : Number(row[1]);
      if (carrier === undefined || !Number.isSafeInteger(carrier))
        malformed = true;
      return;
    }
    const entry: RegExpExecArray | null = METADATA_ENTRY_RE.exec(metadata);
    const transition: Pick<IDeliveryVideoMarker, "detector" | "edge"> | undefined =
      transitions.get(entry?.[1] ?? "");
    if (transition === undefined) return;
    if (carrier === undefined || entry?.[2] === undefined) malformed = true;
    else
      markers.push({ ...transition, carrier, ptsTime: retainTime(entry[2]) });
  }

  async function finish(
    expected: Pick<IAutoMovieDeliveryContentAudit.IPropsExpected, "frameRate" | "frameCount" | "sounds">,
  ): Promise<IDeliveryDecode> {
    const inventory: Pick<IDeliveryDecode, "audio" | "audioIndices"> = {
      audio: inputListed
        ? audioIndices.map(
            (): IAutoMovieDeliveryContentAudit.IStream => ({
              success: false,
              type: "uncovered",
              reason: "The listed audio stream has not been decoded",
            }),
          )
        : createUnlistedAudio(expected),
      audioIndices,
    };
    if (inputListed && videoIndex === undefined)
      return { video: { success: false, type: "missing" }, ...inventory };

    const first: IDeliveryVideoFrame | undefined = frames[0];
    const last: IDeliveryVideoFrame | undefined = frames.at(-1);
    if (
      malformed ||
      videoIndex === undefined ||
      !Number.isSafeInteger(videoIndex) ||
      !isDeliveryRatio(timeBase) ||
      first === undefined ||
      last === undefined
    )
      return {
        video: {
          success: false,
          type: "uncovered",
          reason: "Incomplete or invalid decoder frame evidence",
        },
        ...inventory,
      };

    const clock: IAutoMovieFilmFrameClock =
      sharedClock ?? AutoMovieCompiler.statelessFilm().clock;
    const rate: IAutoMovieProductionFrameRate | null = clock.rate(
      expected.frameRate,
    ).value;
    const step: number | null = rate &&
      clock.ticksPerFrame(timeBase, rate).value;
    const continuous: boolean =
      frames.length === expected.frameCount &&
      step !== null &&
      frames.every(
        (frame: IDeliveryVideoFrame, index: number): boolean =>
          frame.index === index &&
          frame.pts === clock.boundary(index, step).value &&
          frame.duration === step,
      );
    const observations:
      | IAutoMovieDeliveryContentAudit.IObservation[]
      | undefined = continuous
        ? readDeliveryVideoMarkers(markers, frames, timeBase, detectors)
        : [];
    if (observations === undefined)
      return {
        video: {
          success: false,
          type: "uncovered",
          reason: "Ambiguous or incomplete video detector markers",
        },
        ...inventory,
      };

    return {
      video: {
        success: true,
        index: videoIndex,
        start: { ticks: first.pts, timeBase },
        end: { ticks: last.pts + last.duration, timeBase },
        continuous,
        observations,
      },
      ...inventory,
    };
  }

  return { push, listing: (): string => listing.join("\n"), finish };
}
const STREAM_LINE_RE: RegExp =
  /^\s+Stream #0:(\d+)(?:\[[^\]]*\])?(?:\([^)]*\))?: (Video|Audio):/u;
const SHOWINFO_PREFIX_RE: RegExp = /^\[Parsed_showinfo_\d+ @ [^\]]+\]\s+(.*)$/u;
const TIMEBASE_CONFIG_RE: RegExp = /^config in time_base:\s*(\d+)\/(\d+),/u;
const SHOWINFO_ROW_RE: RegExp =
  /^n:\s*(\d+)\s+pts:\s*(-?\d+)\s+pts_time:(\S+)\s+duration:\s*(\d+)\s/u;
const METADATA_PREFIX_RE: RegExp = /^\[Parsed_metadata_\d+ @ [^\]]+\]\s+(.*)$/u;
const METADATA_FRAME_RE: RegExp = /^frame:\s*\d+\s+pts:\s*(-?\d+)\s+pts_time:/u;

const METADATA_ENTRY_RE: RegExp = /^([^=\s]+)=(\S+)$/u;
