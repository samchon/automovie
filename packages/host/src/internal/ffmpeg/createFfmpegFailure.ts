/**
 * Report a run that FFmpeg ended with a refused exit status.
 *
 * The message holds the lines from the first one that FFmpeg marks as an
 * error, or the last lines when it marks none. The error's `log` holds
 * everything that was kept.
 *
 * @param truncated Whether the start of the log was dropped.
 */
export function createFfmpegFailure(
  binary: string,
  code: number | null,
  log: string,
  truncated: boolean,
): Error & { readonly log: string } {
  const lines: string[] = log.trimEnd().split(/\r?\n/u);
  const first: number = lines.findIndex((line: string): boolean =>
    SEVERE.test(line),
  );
  const shown: string[] =
    first === -1
      ? lines.slice(-SHOWN_LINES)
      : lines.slice(first, first + SHOWN_LINES);
  return Object.assign(
    new Error(
      `FFmpeg ${binary} exited with ${code}:\n${shown.join("\n")}` +
        (truncated ? "\n(the start of its log was dropped)" : ""),
    ),
    { log },
  );
}

/** A line of `-loglevel level+info` that tells of a failure. */
const SEVERE: RegExp =
  /^(?:\[[^\]]* @ [^\]]*\] )?\[(?:panic|fatal|error)\] /u;

/** Chosen to fit one terminal screen beside the other findings. */
const SHOWN_LINES: number = 20;
