import type {
  IAutoMovieDeliveryDecodeError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IDeliveryAudioTrack } from "./IDeliveryAudioTrack";
import type { IMp4File } from "./mp4/IMp4File";
import type { IMp4Movie } from "./mp4/IMp4Movie";
import type { IMp4Presentation } from "./mp4/IMp4Presentation";
import type { IMp4Track } from "./mp4/IMp4Track";
import { presentMp4Track } from "./mp4/presentMp4Track";
import { readMp4File } from "./mp4/readMp4File";
import { readMp4Movie } from "./mp4/readMp4Movie";
import { toSafeMp4Number } from "./mp4/toSafeMp4Number";

/**
 * Reads how much sound of an audio track an MP4 file presents, from the
 * container's own sample table and edit list, and the track's name and
 * language.
 *
 * An AAC decoder returns whole 1024-sample frames, so the final decoded frame
 * can run past the soundtrack. The container records where presentation ends:
 * the sample table gives the exact media end, with a shortened last sample, and
 * the edit list gives the encoder priming skipped at the start and any part cut
 * or paused. The result counts the sound alone, as the decoder returns it; a
 * pause has no samples.
 *
 * @param path The delivery file whose bytes are audited.
 * @param streamIndex FFmpeg's input stream index, which counts the file's
 *   tracks in order.
 * @returns The presented sound in the track's media clock, or why it is
 *   unknown.
 */
export async function readDeliveryAudioTrack(
  path: string,
  streamIndex: number,
): Promise<IAutoMovieResult<IDeliveryAudioTrack, IAutoMovieDeliveryDecodeError, null>> {
  try {
    const file: IMp4File = await readMp4File(path);
    if (file.movie === undefined)
      return unreadable(streamIndex, "The delivery has no MP4 movie box");
    const movie: IMp4Movie = readMp4Movie(file);
    const track: IMp4Track | undefined = movie.tracks[streamIndex];
    if (track === undefined)
      return unreadable(streamIndex, "The audio track is not listed");
    if (track.handler !== "soun")
      return unreadable(streamIndex, "The selected track is not audio");
    const { media, segments }: IMp4Presentation = presentMp4Track(
      movie.timescale,
      track,
    );
    const altered: IMp4Presentation.ISegment | undefined = segments.find(
      ({ mediaTime, rate }: IMp4Presentation.ISegment): boolean =>
        mediaTime !== null && rate !== 1,
    );
    if (altered !== undefined)
      return unreadable(
        streamIndex,
        `An audio edit plays at the rate ${altered.rate}, not at 1`,
      );
    // Rounded half up to a whole media tick.
    const clock: bigint = BigInt(movie.timescale);
    const duration: number = toSafeMp4Number(
      (media * 2n + clock) / (clock * 2n),
    );
    if (duration === 0)
      return unreadable(streamIndex, "The audio track presents no sound");
    return {
      success: true,
      value: {
        timescale: track.timescale,
        duration,
        ...(track.name === undefined ? {} : { role: track.name }),
        ...(track.language === "und" ? {} : { language: track.language }),
      },
    };
  } catch (error) {
    return unreadable(
      streamIndex,
      "The delivery's MP4 audio timing could not be read: " +
        (error instanceof Error ? error.message : String(error)),
    );
  }
}

/** Report container timing that cannot be attributed to the selected track. */
function unreadable(
  streamIndex: number,
  reason: string,
): IAutoMovieResult<IDeliveryAudioTrack, IAutoMovieDeliveryDecodeError, null> {
  return {
    success: false,
    value: null,
    errors: [{
      domain: "inspection", kind: "delivery-decode", severity: "error",
      path: `streams[${streamIndex}]`, value: streamIndex,
      expected: "A selected MP4 audio track with a positive presented duration",
      reason,
      fix: "Select the intended audio stream or regenerate the delivery with complete audio timing",
    }],
  };
}
