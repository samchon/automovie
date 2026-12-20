import type {
  IAutoMovieDeliveryContentAudit,
  IAutoMovieFilmFrameClock,
  IAutoMovieProductionFrameRate,
} from "@automovie/interface";

import type { IDeliveryDecode } from "./IDeliveryDecode";
import type { IDeliveryVideoFrame } from "./IDeliveryVideoFrame";
import type { IDeliveryVideoLog } from "./IDeliveryVideoLog";
import type { IDeliveryVideoMarker } from "./IDeliveryVideoMarker";
import { isDeliveryRatio } from "./isDeliveryRatio";
import { readDeliveryVideoMarkers } from "./readDeliveryVideoMarkers";

/**
 * Parse native decode records as they arrive. Retain the frame clocks
 * needed to resolve later detector events and skip unrelated diagnostic text.
 */
export function createDeliveryVideoLog(): IDeliveryVideoLog {
  let videoIndex: number | undefined;
  let audioIndex: number | undefined;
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

  function push(line: string): void {
    if (/^Input #0,/u.test(line)) listingInput = true;
    if (listingInput) {
      if (line === "Stream mapping:") {
        listingInput = false;
        inputListed = true;
      }
      const match: RegExpExecArray | null =
        /^\s+Stream #0:(\d+)(?:\[[^\]]*\])?(?:\([^)]*\))?: (Video|Audio):/u.exec(
          line,
        );
      if (match !== null) {
        const index: number = Number(match[1]);
        if (match[2] === "Video") videoIndex ??= index;
        if (match[2] === "Audio") audioIndex ??= index;
      }
    }

    const video: string | undefined =
      /^\[Parsed_showinfo_\d+ @ [^\]]+\]\s+(.*)$/u.exec(line)?.[1];
    if (video !== undefined) {
      const clock: RegExpExecArray | null =
        /^config in time_base:\s*(\d+)\/(\d+),/u.exec(video);
      if (clock !== null) {
        if (timeBase !== undefined) malformed = true;
        timeBase = [Number(clock[1]), Number(clock[2])];
      }
      if (video.startsWith("n:")) {
        const row: RegExpExecArray | null =
          /^n:\s*(\d+)\s+pts:\s*(-?\d+)\s+pts_time:(\S+)\s+duration:\s*(\d+)\s/u.exec(
            video,
          );
        const index: number = Number(row?.[1]);
        const pts: number = Number(row?.[2]);
        const ptsTime: string | undefined = row?.[3];
        const duration: number = Number(row?.[4]);
        if (
          ptsTime === undefined ||
          ![index, pts, duration, pts + duration].every(Number.isSafeInteger) ||
          duration < 1
        )
          malformed = true;
        else frames.push({ index, pts, ptsTime: retainTime(ptsTime), duration });
      }
    }

    const metadata: string | undefined =
      /^\[Parsed_metadata_\d+ @ [^\]]+\]\s+(.*)$/u.exec(line)?.[1];
    if (metadata === undefined) return;
    if (metadata.startsWith("frame:")) {
      const row: RegExpExecArray | null =
        /^frame:\s*\d+\s+pts:\s*(-?\d+)\s+pts_time:/u.exec(metadata);
      carrier = row === null ? undefined : Number(row[1]);
      if (carrier === undefined || !Number.isSafeInteger(carrier))
        malformed = true;
      return;
    }
    const marker: RegExpExecArray | null =
      /^lavfi\.(black_|freezedetect\.freeze_)(start|end)=(\S+)$/u.exec(
        metadata,
      );
    if (marker === null) return;
    if (carrier === undefined || marker[3] === undefined) malformed = true;
    else
      markers.push({
        detector: marker[1] === "black_" ? "black" : "frozen",
        edge: marker[2] === "start" ? "start" : "end",
        carrier,
        ptsTime: retainTime(marker[3]),
      });
  }

  async function finish(
    expected: Pick<IAutoMovieDeliveryContentAudit.IPropsExpected, "frameRate" | "frameCount">,
  ): Promise<IDeliveryDecode> {
    const audio: IAutoMovieDeliveryContentAudit.IStream =
      !inputListed || audioIndex !== undefined
        ? {
            success: false,
            type: "uncovered",
            reason: inputListed
              ? "The listed audio stream has not been decoded"
              : "The delivery input stream listing was incomplete",
          }
        : { success: false, type: "missing" };
    const inventory: Pick<IDeliveryDecode, "audio" | "audioIndex"> = {
      audio,
      ...(audioIndex === undefined ? {} : { audioIndex }),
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

    const { AutoMovieCompiler } = await import("@automovie/compiler");
    const compiler: InstanceType<typeof AutoMovieCompiler> = new AutoMovieCompiler();
    let continuous: boolean;
    try {
      const clock: IAutoMovieFilmFrameClock = compiler.film.clock;
      const rate: IAutoMovieProductionFrameRate | null = clock.rate(expected.frameRate).value;
      const step: number | null = rate && clock.ticksPerFrame(timeBase, rate).value;
      continuous =
        frames.length === expected.frameCount &&
        step !== null &&
        frames.every(
          (frame: IDeliveryVideoFrame, index: number): boolean =>
            frame.index === index &&
            frame.pts === clock.boundary(index, step).value &&
            frame.duration === step,
        );
    } finally {
      compiler.close();
    }
    const observations:
      | IAutoMovieDeliveryContentAudit.IObservation[]
      | undefined = continuous
        ? readDeliveryVideoMarkers(markers, frames, timeBase)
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

  return { push, finish };
}
