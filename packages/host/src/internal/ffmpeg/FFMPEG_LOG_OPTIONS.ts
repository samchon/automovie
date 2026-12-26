/**
 * The options that begin every media-encoder run of the host: no banner, and
 * the level before each message, so that a failure is found by its level and
 * not by its place in the log. `readFfmpegText` takes the levels out again.
 */
export const FFMPEG_LOG_OPTIONS: readonly string[] = [
  "-hide_banner",
  "-loglevel",
  "level+info",
];
