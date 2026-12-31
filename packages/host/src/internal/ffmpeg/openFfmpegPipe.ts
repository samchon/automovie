import type { AutoMovieHostFfmpeg } from "../../ffmpeg/AutoMovieHostFfmpeg";
import type { IFfmpegInput } from "./IFfmpegInput";
import type { IFfmpegPipe } from "./IFfmpegPipe";
import type { ILineReader } from "./ILineReader";
import { createFfmpegInput } from "./createFfmpegInput";
import { createLineReader } from "./createLineReader";
import { runFfmpeg } from "./runFfmpeg";

/**
 * Start FFmpeg with an open standard input, so frames stream from memory at the
 * speed the process takes them. The optional line consumer sees the whole
 * reference log before the diagnostic suffix is returned.
 *
 * @param run Runs the process; every path of a render uses the same one.
 */
export function openFfmpegPipe(
  binary: string,
  args: readonly string[],
  read?: (line: string) => void,
  run: AutoMovieHostFfmpeg.IRun = runFfmpeg,
): IFfmpegPipe {
  const input: IFfmpegInput = createFfmpegInput();
  const stop: AbortController = new AbortController();
  const lines: ILineReader | undefined = read && createLineReader(read);
  let consumerFailure: Error | undefined;
  function consume<T>(operation: () => T): T {
    try {
      return operation();
    } catch (cause) {
      consumerFailure ??= new Error("FFmpeg reference log consumer failed", {
        cause,
      });
      throw consumerFailure;
    }
  }

  async function execute(): Promise<string> {
    let log: string;
    try {
      // Supplying a consumer keeps the runner's diagnostic suffix bounded.
      log = await run(binary, args, undefined, {
        stdin: input,
        stderr: (chunk: string): void => {
          if (lines) consume((): void => lines.push(chunk));
        },
        signal: stop.signal,
      });
      if (lines) consume((): void => lines.finish());
    } catch (error) {
      const failure: Error =
        consumerFailure ??
        (error instanceof Error ? error : new Error(String(error)));
      input.fail(failure);
      throw failure;
    }
    // A frame the process left behind was never encoded.
    input.fail(
      new Error(`FFmpeg ${binary} closed before receiving all frames`),
    );
    return log;
  }
  const done: Promise<string> = execute();
  // The child may exit before `finish()` is called; `write()` and `finish()`
  // both report it then.
  done.catch((): undefined => undefined);

  return {
    write: (chunk: Uint8Array): Promise<void> => input.write(chunk),
    finish(): Promise<string> {
      input.end();
      return done;
    },
    async abort(): Promise<void> {
      stop.abort();
      input.fail(new Error(`FFmpeg ${binary} was stopped`));
      await done.catch((): undefined => undefined);
    },
  };
}
