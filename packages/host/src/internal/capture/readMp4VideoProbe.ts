import type { AutoMovieHostCapture } from "../../capture/AutoMovieHostCapture";
import type { IMp4Movie } from "../delivery/mp4/IMp4Movie";
import type { IMp4Presentation } from "../delivery/mp4/IMp4Presentation";
import type { IMp4Track } from "../delivery/mp4/IMp4Track";
import { presentMp4Track } from "../delivery/mp4/presentMp4Track";

/**
 * Read the first video track's facts from the headers of an MP4 or QuickTime
 * file, whose whole numbers give the exact rate and length.
 *
 * @returns Null when the file has no video track or its pictures last
 *   unequally, so that no one rate describes them.
 */
export function readMp4VideoProbe(
  movie: IMp4Movie,
): AutoMovieHostCapture.IVideoProbe | null {
  // FFmpeg numbers its streams in the order of the tracks.
  const streamIndex: number = movie.tracks.findIndex(
    ({ handler }: IMp4Track): boolean => handler === "vide",
  );
  const track: IMp4Track | undefined = movie.tracks[streamIndex];
  const raster: IMp4Track["entry"]["raster"] = track?.entry.raster;
  if (track === undefined || raster === undefined || !track.samples.delta)
    return null;
  const { duration, scale }: IMp4Presentation = presentMp4Track(
    movie.timescale,
    track,
  );
  return {
    streamIndex,
    durationSeconds: Number(duration) / Number(scale),
    fps: track.timescale / track.samples.delta,
    width: raster.width,
    height: raster.height,
  };
}
