import { spawn, type ChildProcess } from "node:child_process";

import type { AutoMovieHostFfmpeg } from "../../ffmpeg/AutoMovieHostFfmpeg";
import type { IFfmpegPipeLog } from "./IFfmpegPipeLog";
import { createFfmpegFailure } from "./createFfmpegFailure";
import { createFfmpegPipeLog } from "./createFfmpegPipeLog";
import { writeFfmpegInput } from "./writeFfmpegInput";

/**
 * Run FFmpeg once with the given arguments, resolving with its error output
 * when it exits as `accept` allows and rejecting otherwise.
 *
 * FFmpeg writes its log, including a probe of every input, to its error output,
 * so that text is what callers read. By default only exit status 0 is accepted;
 * a probe that names no output exits 1 by design and accepts it.
 * `createFfmpegFailure` describes a rejection and carries the log.
 *
 * Output consumers, when provided, receive chunks as the child writes them, and
 * the run then keeps only the last part of the error output itself. A failure of
 * a consumer or of the input terminates the child and rejects after it closed.
 */
export function runFfmpeg(
  binary: string,
  args: readonly string[],
  accept: (code: number | null) => boolean = (code: number | null): boolean =>
    code === 0,
  output?: AutoMovieHostFfmpeg.IStreams,
): Promise<string> {
  return new Promise<string>(
    (resolve: (log: string) => void, reject: (error: Error) => void): void => {
      const child: ChildProcess = spawn(binary, [...args], {
        stdio: [
          output?.stdin === undefined ? "ignore" : "pipe",
          output?.stdout === undefined ? "ignore" : "pipe",
          "pipe",
        ],
        windowsHide: true,
      });
      let whole: string = "";
      const suffix: IFfmpegPipeLog | undefined =
        output?.stderr === undefined ? undefined : createFfmpegPipeLog();
      let refusal: Error | undefined;
      let closed: boolean = false;
      function refuse(error: Error): void {
        if (closed || refusal !== undefined) return;
        refusal = error;
        child.kill();
        // A descendant can keep inherited pipes open after the child exits.
        child.stdin?.destroy();
        child.stdout?.destroy();
        child.stderr?.destroy();
      }
      function consume<Chunk>(
        stream: "stdout" | "stderr",
        reader: ((chunk: Chunk) => void) | undefined,
        chunk: Chunk,
      ): void {
        if (reader === undefined || refusal !== undefined) return;
        try {
          reader(chunk);
        } catch (cause) {
          refuse(
            new Error(
              `FFmpeg ${binary} ${stream} consumer failed: ${cause instanceof Error ? cause.message : String(cause)}`,
              { cause },
            ),
          );
        }
      }
      function stop(): void {
        refuse(new Error(`FFmpeg ${binary} was stopped`));
      }
      child.stdout?.on("data", (chunk: Buffer): void =>
        consume("stdout", output?.stdout, chunk),
      );
      child.stderr!.setEncoding("utf8");
      child.stderr!.on("data", (chunk: string): void => {
        if (suffix === undefined) whole += chunk;
        else suffix.push(chunk);
        consume("stderr", output?.stderr, chunk);
      });
      child.on("error", (error: Error): void => {
        closed = true;
        output?.signal?.removeEventListener("abort", stop);
        reject(
          refusal ?? new Error(`FFmpeg ${binary} did not start`, { cause: error }),
        );
      });
      child.on("close", (code: number | null): void => {
        closed = true;
        output?.signal?.removeEventListener("abort", stop);
        const log: string = suffix?.finish() ?? whole;
        if (refusal !== undefined) reject(refusal);
        else if (accept(code)) resolve(log);
        else
          reject(
            createFfmpegFailure(
              binary,
              code,
              log,
              suffix?.truncated() ?? false,
            ),
          );
      });
      if (output?.signal?.aborted === true) stop();
      else output?.signal?.addEventListener("abort", stop);
      if (output?.stdin !== undefined)
        writeFfmpegInput(child, output.stdin).catch((cause: unknown): void =>
          refuse(
            new Error(
              `FFmpeg ${binary} input failed: ${cause instanceof Error ? cause.message : String(cause)}`,
              { cause },
            ),
          ),
        );
    },
  );
}
