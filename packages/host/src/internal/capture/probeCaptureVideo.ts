import type { AutoMovieHostCapture } from "../../capture/AutoMovieHostCapture";
import type { AutoMovieHostFfmpeg } from "../../ffmpeg/AutoMovieHostFfmpeg";
import type { IMp4File } from "../delivery/mp4/IMp4File";
import { readMp4File } from "../delivery/mp4/readMp4File";
import { readMp4Movie } from "../delivery/mp4/readMp4Movie";
import { FFMPEG_LOG_OPTIONS } from "../ffmpeg/FFMPEG_LOG_OPTIONS";
import { readCaptureVideoProbe } from "./readCaptureVideoProbe";
import { readMp4VideoProbe } from "./readMp4VideoProbe";

/**
 * Read a video file's raster, rate and length: from its own headers for an MP4
 * or QuickTime file of one rate, and from FFmpeg's description otherwise.
 *
 * @param run Runs FFmpeg where the headers do not answer.
 */
export async function probeCaptureVideo(
  ffmpeg: string,
  file: string,
  run: AutoMovieHostFfmpeg.IRun,
): Promise<AutoMovieHostCapture.IVideoProbe> {
  return (
    (await readHeaders(file)) ??
    readCaptureVideoProbe(
      await run(ffmpeg, [
        ...FFMPEG_LOG_OPTIONS,
        "-threads",
        "1",
        "-i",
        file,
        "-map",
        "0:v:0",
        "-vf",
        "showinfo=checksum=0",
        "-frames:v",
        "1",
        "-f",
        "null",
        "-",
      ]),
    )
  );
}

/** Another container and a fragmented file have no such headers. */
async function readHeaders(
  path: string,
): Promise<AutoMovieHostCapture.IVideoProbe | null> {
  try {
    const file: IMp4File = await readMp4File(path);
    return readMp4VideoProbe(readMp4Movie(file));
  } catch {
    return null;
  }
}
