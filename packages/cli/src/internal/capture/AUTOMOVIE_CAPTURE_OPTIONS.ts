/**
 * The options `automovie capture` takes for itself, written `--<name>`; every
 * other option is a key of the capture request grammar.
 *
 * `readCaptureHostOptions` takes exactly these out of the command
 * line, and documents each with the requirement it serves. It reads the
 * `--resume` switch itself, because these options each need a value.
 */
export const AUTOMOVIE_CAPTURE_OPTIONS: readonly string[] = [
  "module",
  "file",
  "props",
  "out",
  "backend",
  "timeout-ms",
  "world-root",
  "retained",
  "record-sha256",
  "frames",
  "limit",
  "view",
  "pass",
  "projection-key",
  "video-sha256",
  "stream",
  "review-rate",
  "review-frames",
  "decisive",
];
