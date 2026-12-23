import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

import { FFMPEG_LOG_OPTIONS } from "../ffmpeg/FFMPEG_LOG_OPTIONS";
import { runFfmpeg } from "../ffmpeg/runFfmpeg";
import { decodeDeliveryAudio } from "./decodeDeliveryAudio";

/**
 * Audits a soundtrack exactly as the delivery encoder feeds it: resampled to 48
 * kHz stereo, padded with silence and cut at the film's length, rounded to the nearest sample. The cut is made inside the filter graph, ahead
 * of the frame log, so the log and the PCM see the same samples; an output `-t`
 * would shorten only the PCM. This is the source the encoded audio is compared
 * with. Uncompressed PCM has no codec padding, so every decoded sample is
 * presented.
 *
 * @param binary The FFmpeg executable already resolved by the delivery host.
 * @param soundtrack The soundtrack file the encoder read.
 * @param seconds The film's length, at which the encoder cuts the sound.
 * @param thresholds The audio silence threshold and minimum duration.
 * @param run The established FFmpeg process owner with separate output
 *   consumers.
 * @returns Source audio evidence as stream zero, or a reason it is uncovered.
 */
export async function runDeliverySourceAudioDecode(
  binary: string,
  soundtrack: string,
  seconds: number,
  thresholds: IAutoMovieDeliveryContentAudit.IThresholdsSilence,
  run: typeof runFfmpeg,
): Promise<IAutoMovieDeliveryContentAudit.IStream> {
  const samples: number = Math.round(seconds * SOURCE_SAMPLE_RATE);
  if (!Number.isSafeInteger(samples) || samples < 1)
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
      [
        "aresample=" + SOURCE_SAMPLE_RATE,
        "aformat=sample_fmts=flt:channel_layouts=stereo",
        "apad=whole_len=" + samples,
        "atrim=end_sample=" + samples,
        "ashowinfo",
      ].join(","),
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
  );
}

/**
 * The delivery encoder's soundtrack rate, in Hz.
 */
const SOURCE_SAMPLE_RATE: number = 48_000;
