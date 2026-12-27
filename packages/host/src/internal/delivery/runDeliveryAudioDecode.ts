import type {
  IAutoMovieDeliveryContentAudit,
  IAutoMovieDeliveryDecodeError,
  IAutoMovieResult,
} from "@automovie/interface";

import { runFfmpeg } from "../ffmpeg/runFfmpeg";
import type { DeliveryLoudnessMeter } from "./DeliveryLoudnessMeter";
import type { IDeliveryAudioTrack } from "./IDeliveryAudioTrack";
import type { PendingAudioBudget } from "./PendingAudioBudget";
import { decodeDeliveryAudio } from "./decodeDeliveryAudio";
import { planDeliveryAudioDecode } from "./planDeliveryAudioDecode";

/**
 * Audits audio from the same encoded artifact as the video decode. Uses
 * streamed PCM for content, the decoder's native sample clock for coverage and
 * the container's presented duration to separate codec padding. The evidence
 * has the role and language that the container states for the track.
 *
 * @param binary The FFmpeg executable already resolved by the delivery host.
 * @param path The encoded artifact to decode without modification.
 * @param place The audio stream observed in the input listing: its index in the
 *   file, its place among the audio streams and its container evidence.
 * @param thresholds The audio silence threshold and minimum duration.
 * @param run The established FFmpeg process owner with separate output
 *   consumers.
 * @param meter Creates the render's loudness meter, when the decoded loudness
 *   and true peak are measured.
 * @param pending The PCM allowance shared by the tracks in this audit.
 * @returns Audio evidence or a reason decoded content is uncovered.
 */
export async function runDeliveryAudioDecode(
  binary: string,
  path: string,
  { streamIndex, order, track }: IAudioPlace,
  thresholds: IAutoMovieDeliveryContentAudit.IThresholdsSilence,
  run: typeof runFfmpeg,
  meter?: DeliveryLoudnessMeter,
  pending?: PendingAudioBudget,
): Promise<IAutoMovieDeliveryContentAudit.IStream> {
  if (!track.success || track.value === null)
    return {
      success: false,
      type: "uncovered",
      reason: track.success
        ? "The audio track has no verified presented timing"
        : track.errors.map(({ reason }) => reason).join("\n"),
    };
  const { role, language, ...presented }: IDeliveryAudioTrack = track.value;
  const stream: IAutoMovieDeliveryContentAudit.IStream =
    await decodeDeliveryAudio(
      binary,
      planDeliveryAudioDecode(path, order),
      streamIndex,
      thresholds,
      run,
      presented,
      meter,
      pending,
    );
  return stream.success
    ? {
        ...stream,
        ...(role === undefined ? {} : { role }),
        ...(language === undefined ? {} : { language }),
      }
    : stream;
}

interface IAudioPlace {
  streamIndex: number;
  order: number;
  track: IAutoMovieResult<IDeliveryAudioTrack, IAutoMovieDeliveryDecodeError, null>;
}
