import { spawn, type ChildProcess } from "node:child_process";
import type { Writable } from "node:stream";

import type { IFfmpegPipe } from "./IFfmpegPipe";
import type { IFfmpegPipeLog } from "./IFfmpegPipeLog";
import { createFfmpegPipeLog } from "./createFfmpegPipeLog";

/**
 * Spawn FFmpeg with a writable `stdin` pipe so frames stream directly from
 * memory with proper Node.js `drain` backpressure and clean termination on
 * error or abort. The optional line consumer sees the whole reference log
 * before the diagnostic suffix is returned.
 */
export function openFfmpegPipe(
  binary: string,
  args: readonly string[],
  read?: (line: string) => void,
): IFfmpegPipe {
  const diagnosticLines: number = 12;
  const child: ChildProcess = spawn(binary, [...args], {
    stdio: ["pipe", "ignore", "pipe"],
    windowsHide: true,
  });
  const output: IFfmpegPipeLog = createFfmpegPipeLog(read);
  let refusal: Error | undefined;
  let failure: Error | undefined;
  let closed: boolean = false;

  const done: Promise<string> = new Promise<string>(
    (
      resolve: (output: string) => void,
      reject: (error: Error) => void,
    ): void => {
      child.stderr!.setEncoding("utf8");
      child.stderr!.on("data", (chunk: string): void => {
        if (refusal !== undefined) return;
        try {
          output.push(chunk);
        } catch (cause) {
          refusal = new Error("FFmpeg reference log consumer failed", { cause });
          child.kill();
        }
      });
      // Ignore EPIPE / destroyed stdin writes when FFmpeg exits early; the
      // `close` handler surfaces FFmpeg's exit status and stderr tail.
      child.stdin!.on("error", (): void => undefined);
      child.on("error", (error: Error): void => {
        closed = true;
        failure = refusal ?? new Error(`FFmpeg ${binary} did not start`, { cause: error });
        reject(failure);
      });
      child.on("close", (code: number | null): void => {
        closed = true;
        if (failure !== undefined) return;
        let log: string = "";
        if (refusal === undefined) {
          try {
            log = output.finish();
          } catch (cause) {
            refusal = new Error("FFmpeg reference log consumer failed", { cause });
          }
        }
        if (refusal !== undefined) {
          failure = refusal;
          reject(failure);
        } else if (code === 0) {
          resolve(log);
        } else {
          failure = new Error(
            `FFmpeg ${binary} exited with ${code}:\n${log.trimEnd().split(/\r?\n/u).slice(-diagnosticLines).join("\n")}`,
          );
          reject(failure);
        }
      });
    },
  );
  // Prevent unhandled rejection if the child exits before `finish()` is called;
  // `write()` and `finish()` both observe `done`.
  done.catch((): undefined => undefined);

  async function write(chunk: Uint8Array): Promise<void> {
    if (failure !== undefined) throw failure;
    if (closed)
      throw new Error(`FFmpeg ${binary} closed before receiving all frames`);
    const stdin: Writable = child.stdin!;
    await new Promise<undefined>(
      (
        resolve: (value: undefined) => void,
        reject: (error: Error) => void,
      ): void => {
        // Node 24 writable.js afterWrite can signal drain before invoking
        // the callback. A true return only permits another write.
        let drained: boolean = false;
        let written: boolean = false;
        function cleanup(): void {
          stdin.off("drain", onDrain);
          child.off("close", onClose);
          child.off("error", onError);
        }
        function complete(): void {
          if (!written || !drained) return;
          cleanup();
          resolve(undefined);
        }
        function onDrain(): void {
          drained = true;
          complete();
        }
        function onWritten(error?: Error | null): void {
          if (error !== undefined && error !== null) {
            cleanup();
            reject(refusal ?? failure ?? error);
            return;
          }
          written = true;
          complete();
        }
        function onClose(): void {
          cleanup();
          reject(
            failure ??
              new Error(`FFmpeg ${binary} closed while writing frames`),
          );
        }
        function onError(): void {
          cleanup();
          reject(failure ?? new Error(`FFmpeg ${binary} did not start`));
        }
        drained = stdin.write(chunk, onWritten);
        if (!drained) stdin.once("drain", onDrain);
        child.once("close", onClose);
        child.once("error", onError);
      },
    );
  }

  function finish(): Promise<string> {
    if (!closed) child.stdin!.end();
    return done;
  }

  async function abort(): Promise<void> {
    if (!closed) {
      child.stdin!.destroy();
      child.kill();
    }
    await done.catch((): undefined => undefined);
  }

  return { write, finish, abort };
}
