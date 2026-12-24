import { runFfmpeg } from "./runFfmpeg";

/**
 * Read the major version of an FFmpeg, which decides how some options are
 * named. A build that states no release, such as `N-116023-g8ab1ae0b6c`, is
 * taken for the first release with the newer names, 7.
 */
export async function readFfmpegMajor(
  binary: string,
  run: typeof runFfmpeg = runFfmpeg,
): Promise<number> {
  let text: string = "";
  await run(binary, ["-version"], undefined, {
    stdout: (chunk: Uint8Array): void => {
      text += Buffer.from(chunk).toString("latin1");
    },
  });
  return Number(/^ffmpeg version n?(\d+)\./u.exec(text)?.[1] ?? 7);
}
