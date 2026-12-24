import type { AutoMovieHostCapture } from "../../capture/AutoMovieHostCapture";
import { readFfmpegText } from "../ffmpeg/readFfmpegText";

/**
 * Extract the first encoded video stream from an FFmpeg probe, for a container
 * whose headers the host does not read itself.
 */
export function readCaptureVideoProbe(
  text: string,
): AutoMovieHostCapture.IVideoProbe {
  const log: string = readFfmpegText(text);
  const duration: RegExpMatchArray | null = log.match(
    /Duration:\s*(\d+):(\d{2}):(\d{2}(?:\.\d+)?)/u,
  );
  if (duration === null)
    throw new Error("FFmpeg reported no duration for the video");
  const stream: string | undefined = log
    .split(/\r?\n/u)
    .find((line: string): boolean =>
      /^\s*Stream #0:\d+(?:\[[^\]]*\])?(?:\([^)]*\))?:\s*Video:/u.test(line),
    );
  if (stream === undefined)
    throw new Error("FFmpeg reported no video stream in the file");
  const streamIndex: number = Number(/^\s*Stream #0:(\d+)/u.exec(stream)?.[1]);
  const size: RegExpMatchArray | null = stream.match(
    /[ ,](\d+)x(\d+)[ ,[]/u,
  );
  const exact: RegExpMatchArray | null =
    /^\[Parsed_showinfo_\d+ @ [^\r\n]+?\] config in time_base:\s*\d+\/\d+,\s*frame_rate:\s*(\d+)\/(\d+)(?=\s|$)/mu.exec(
      log,
    );
  const numerator: number = Number(exact?.[1]);
  const denominator: number = Number(exact?.[2]);
  const printed: RegExpMatchArray | null =
    stream.match(/([\d.]+) fps/u) ?? stream.match(/([\d.]+) tbr/u);
  const fps: number | null =
    Number.isSafeInteger(numerator) &&
    numerator > 0 &&
    Number.isSafeInteger(denominator) &&
    denominator > 0
      ? numerator / denominator
      : printed === null
        ? null
        : Number(printed[1]);
  if (size === null || fps === null || !Number.isSafeInteger(streamIndex))
    throw new Error(
      `FFmpeg reported no size or rate for the video stream: ${stream.trim()}`,
    );
  return {
    streamIndex,
    durationSeconds:
      Number(duration[1]) * 3600 +
      Number(duration[2]) * 60 +
      Number(duration[3]),
    fps,
    width: Number(size[1]),
    height: Number(size[2]),
  };
}
