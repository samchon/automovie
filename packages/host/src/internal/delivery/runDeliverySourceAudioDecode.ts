import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

import { FFMPEG_LOG_OPTIONS } from "../ffmpeg/FFMPEG_LOG_OPTIONS";
import { runFfmpeg } from "../ffmpeg/runFfmpeg";
import type { IDeliverySoundFormat } from "./IDeliverySoundFormat";
import type { PendingAudioBudget } from "./PendingAudioBudget";
import { decodeDeliveryAudio } from "./decodeDeliveryAudio";

/**
 * Audits a soundtrack exactly as the delivery encoder feeds it: converted to the
 * encoder's format, padded with silence and cut at the film's length, rounded to the nearest sample. The cut is made inside the filter graph, ahead
 * of the frame log, so the log and the PCM see the same samples; an output `-t`
 * would shorten only the PCM. This is the source the encoded audio is compared
 * with. Uncompressed PCM has no codec padding, so every decoded sample is
 * presented.
 *
 * @param binary The FFmpeg executable already resolved by the delivery host.
 * @param soundtrack The soundtrack file the encoder read.
 * @param seconds The film's length, at which the encoder cuts the sound.
 * @param format The rate and channels the encoder wrote, or null to keep those
 *   of the soundtrack.
 * @param thresholds The audio silence threshold and minimum duration.
 * @param run The established FFmpeg process owner with separate output
 *   consumers.
 * @param pending The PCM allowance shared by the tracks in this audit.
 * @returns Source audio evidence as stream zero, or a reason it is uncovered.
 */
export async function runDeliverySourceAudioDecode(
  binary: string,
  soundtrack: string,
  seconds: number,
  format: IDeliverySoundFormat | null,
  thresholds: IAutoMovieDeliveryContentAudit.IThresholdsSilence,
  run: typeof runFfmpeg,
  pending?: PendingAudioBudget,
): Promise<IAutoMovieDeliveryContentAudit.IStream> {
  const samples: number =
    format === null ? 1 : Math.round(seconds * format.sampleRate);
  if (
    !(seconds > 0 && seconds < Infinity) ||
    !Number.isSafeInteger(samples) ||
    samples < 1
  )
    return {
      success: false,
      type: "uncovered",
      reason:
        "The encoder's soundtrack duration is not a positive sample count",
    };
  return decodeDeliveryAudio(
    binary,
    [
      ...FFMPEG_LOG_OPTIONS,
      "-nostdin",
      "-nostats",
      "-xerror",
      "-i",
      soundtrack,
      "-map",
      "0:a:0",
      "-vn",
      "-af",
      (format === null
        ? [
            "aformat=sample_fmts=flt",
            `apad=whole_dur=${seconds.toFixed(6)}`,
            `atrim=end=${seconds.toFixed(6)}`,
            "ashowinfo",
          ]
        : [
            `aresample=${format.sampleRate}`,
            `aformat=sample_fmts=flt:channel_layouts=${format.channels}c`,
            `apad=whole_len=${samples}`,
            `atrim=end_sample=${samples}`,
            "ashowinfo",
          ]
      ).join(","),
      "-c:a",
      "pcm_f32le",
      "-f",
      "f32le",
      "pipe:1",
    ],
    0,
    thresholds,
    run,
    undefined,
    undefined,
    pending,
  );
}
