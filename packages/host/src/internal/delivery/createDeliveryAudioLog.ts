import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

import { readFfmpegText } from "../ffmpeg/readFfmpegText";
import { DELIVERY_AUDIO_DETECTOR } from "./DELIVERY_AUDIO_DETECTOR";
import type { IDeliveryAudioLog } from "./IDeliveryAudioLog";
import type { IDeliveryAudioScan } from "./IDeliveryAudioScan";
import type { IDeliveryAudioTiming } from "./IDeliveryAudioTiming";

/**
 * Accumulates exact decoded coverage from FFmpeg's audio frame log.
 *
 * The decoder returns whole codec frames, so the last one can extend past the
 * presentation the container records. Samples beyond that end, all within the
 * final decoded frame, are codec padding: they leave the stream's coverage and
 * content and are reported as trailing padding. A longer overrun is kept, so
 * the audit still sees the real duration.
 *
 * @returns A line consumer, the first decoded frame format and a completion
 *   operation that reconciles timing with the PCM byte stream and the
 *   container.
 */
export function createDeliveryAudioLog(): IDeliveryAudioLog {
  let format: IDeliveryAudioLog.IFormat | undefined;
  let firstPts: number = 0;
  let nextPts: number = 0;
  let frames: number = 0;
  let sampleFrames: number = 0;
  let lastSamples: number = 0;
  let malformed: boolean = false;
  let continuous: boolean = true;

  return {
    push(line: string): void {
      const output: string | undefined =
        /^\[Parsed_ashowinfo_\d+ @ [^\]]+\]\s+(n:.*)$/u.exec(
          readFfmpegText(line),
        )?.[1];
      if (output === undefined) return;
      const row: RegExpExecArray | null =
        /^n:(\d+)\s+pts:(-?\d+)\s+pts_time:\S+\s+fmt:flt\s+channels:(\d+)\s+chlayout:(.*?)\s+rate:(\d+)\s+nb_samples:(\d+)\s/u.exec(
          output,
        );
      const index: number = Number(row?.[1]);
      const pts: number = Number(row?.[2]);
      const channels: number = Number(row?.[3]);
      const sampleRate: number = Number(row?.[5]);
      const samples: number = Number(row?.[6]);
      if (
        ![
          index,
          pts,
          channels,
          sampleRate,
          samples,
          pts + samples,
          sampleFrames + samples,
        ].every(Number.isSafeInteger) ||
        channels < 1 ||
        sampleRate < 1 ||
        samples < 1
      ) {
        malformed = true;
        return;
      }
      if (format === undefined) {
        format = { channels, sampleRate, layout: row?.[4] ?? "" };
        firstPts = pts;
        nextPts = pts;
      } else if (
        format.channels !== channels ||
        format.sampleRate !== sampleRate
      )
        malformed = true;

      continuous &&= index === frames && pts === nextPts;
      frames++;
      sampleFrames += samples;
      lastSamples = samples;
      nextPts = pts + samples;
    },
    format: (): IDeliveryAudioLog.IFormat | undefined => format,
    finish(
      index: number,
      pcm: IDeliveryAudioScan.IMeasurement,
      presented: IDeliveryAudioTiming | undefined,
    ): IAutoMovieDeliveryContentAudit.IStream {
      if (malformed || format === undefined)
        return {
          success: false,
          type: "uncovered",
          reason: "Incomplete or invalid audio frame evidence",
        };
      if (!pcm.valid || pcm.sampleFrames !== sampleFrames)
        return {
          success: false,
          type: "uncovered",
          reason: "Decoded audio samples and frame evidence do not agree",
        };
      const sampleRate: number = format.sampleRate;
      if (presented !== undefined && presented.timescale !== sampleRate)
        return {
          success: false,
          type: "uncovered",
          reason: "The container and decoded audio clocks differ",
        };
      const overrun: number =
        presented === undefined ? 0 : sampleFrames - presented.duration;
      const padding: number =
        overrun > 0 && overrun < lastSamples ? overrun : 0;
      function timestamp(
        ticks: number,
      ): IAutoMovieDeliveryContentAudit.ITimestamp {
        return {
          ticks,
          timeBase: [1, sampleRate],
        };
      }
      return {
        success: true,
        index,
        start: timestamp(firstPts),
        end: timestamp(nextPts - padding),
        sampleRate,
        continuous,
        ...(padding === 0 ? {} : { trailingPadding: padding }),
        ...(pcm.loudness === undefined ? {} : { loudness: pcm.loudness }),
        // @todo Waits for a member of the stream in `interface` that says why its
        // loudness is missing: `...(pcm.unmeasured === undefined ? {} : { unmeasured })`.
        observations:
          continuous && overrun < lastSamples
            ? pcm.silent.map(
                (range): IAutoMovieDeliveryContentAudit.IObservation => ({
                  detector: DELIVERY_AUDIO_DETECTOR,
                  start: timestamp(firstPts + range.start),
                  end:
                    range.end === null ? null : timestamp(firstPts + range.end),
                }),
              )
            : [],
      };
    },
  };
}
