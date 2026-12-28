import type { IAutoMovieAuditEncodedPresentationProbe } from "@automovie/interface";

import { runFfmpeg } from "../ffmpeg/runFfmpeg";
import type { IMp4File } from "./mp4/IMp4File";
import type { IMp4Movie } from "./mp4/IMp4Movie";
import type { IMp4Presentation } from "./mp4/IMp4Presentation";
import type { IMp4PresentationSegment } from "./mp4/IMp4PresentationSegment";
import type { IMp4Track } from "./mp4/IMp4Track";
import { presentMp4Track } from "./mp4/presentMp4Track";
import { readMp4File } from "./mp4/readMp4File";
import { readMp4Movie } from "./mp4/readMp4Movie";
import { planDeliveryInput } from "./planDeliveryInput";
import { readDeliveryStreams } from "./readDeliveryStreams";

/**
 * Probe an encoded MP4 or QuickTime file of any codec: what each stream is
 * from FFmpeg's listing, and its exact times from the file's own boxes, whose
 * tracks FFmpeg counts in order.
 *
 * A duration is what the edit list presents, on the nearest tick of the
 * track's own clock, so encoder priming is no part of it.
 *
 * @param binary The FFmpeg executable.
 * @param path The file to read.
 * @param listing The log of an earlier run that opened the file. FFmpeg lists the streams of an
 *   input before it decodes any, so a run of its own is needed only without one.
 * @param boxes Gives the boxes of the file, which its other checks share.
 * @throws When the file cannot be read, or the two sources disagree on the
 *   number of streams.
 */
export async function readDeliveryPresentation(
  binary: string,
  path: string,
  listing?: string,
  run: typeof runFfmpeg = runFfmpeg,
  boxes: () => Promise<IMp4File> = (): Promise<IMp4File> => readMp4File(path),
): Promise<IAutoMovieAuditEncodedPresentationProbe> {
  const streams: ReturnType<typeof readDeliveryStreams> = readDeliveryStreams(
    listing ?? await run(binary, [
      ...planDeliveryInput(path),
      ...["-map", "0", "-c", "copy", "-f", "null", "-"],
    ]),
  );
  const movie: IMp4Movie = readMp4Movie(await boxes());
  if (movie.tracks.length !== streams.length)
    throw new Error(
      `the file holds ${movie.tracks.length} tracks, and FFmpeg lists ${streams.length}`,
    );
  return {
    streams: streams.map(
      (
        stream: (typeof streams)[number],
        index: number,
      ): IAutoMovieAuditEncodedPresentationProbe.IStream => ({
        ...stream,
        ...readTimes(movie, movie.tracks[index]!),
      }),
    ),
  };
}

function readTimes(
  movie: IMp4Movie,
  track: IMp4Track,
): Pick<
  IAutoMovieAuditEncodedPresentationProbe.IStream,
  "time_base" | "duration_ts" | "start_time" | "avg_frame_rate"
> {
  const { scale, duration, segments }: IMp4Presentation = presentMp4Track(
    movie.timescale,
    track,
  );
  const clock: bigint = BigInt(movie.timescale);
  const video: boolean = track.handler === "vide";
  const shown: IMp4PresentationSegment | undefined = segments.find(
    ({ mediaTime }: IMp4PresentationSegment): boolean => mediaTime !== null,
  );
  // A picture reordered without an edit appears later than the track starts.
  let late: bigint = 0n;
  if (video && shown !== undefined) {
    let first: number = Infinity;
    for (const { compositionTime } of track.samples)
      first = Math.min(first, compositionTime);
    if (first !== Infinity) late = BigInt(first) * clock - shown.mediaTime!;
  }
  const start: bigint = (shown?.start ?? 0n) + (late > 0n ? late : 0n);
  return {
    time_base: `1/${track.timescale}`,
    duration_ts: String((duration * 2n + clock) / (clock * 2n)),
    start_time: String(Number(start) / Number(scale)),
    ...(video
      ? {
          avg_frame_rate: `${track.samples.count * track.timescale}/${track.samples.duration}`,
        }
      : {}),
  };
}
