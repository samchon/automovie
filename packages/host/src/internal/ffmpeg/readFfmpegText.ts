/**
 * Take out the level that `-loglevel level+info` puts before each message:
 * `[scale @ 0x5] [info] text` becomes `[scale @ 0x5] text`. A log written
 * without levels stays as it is.
 */
export function readFfmpegText(log: string): string {
  return log.replace(LEVEL, "$1");
}

const LEVEL: RegExp =
  /^((?:\[[^\]\r\n]* @ [^\]\r\n]*\] )?)\[(?:panic|fatal|error|warning|info|verbose|debug|trace)\] /gmu;
