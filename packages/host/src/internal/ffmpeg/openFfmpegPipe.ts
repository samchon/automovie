import type { Writable } from "node:stream";
import { spawn, type ChildProcess } from "node:child_process";

import type { IFfmpegPipe } from "./IFfmpegPipe";

/**
 * Spawn FFmpeg with a writable `stdin` pipe so frames stream directly from
 * memory with proper Node.js `drain` backpressure and clean termination on
 * error or abort.
 */
export function openFfmpegPipe(
  binary: string,
  args: readonly string[],
): IFfmpegPipe {
  const child: ChildProcess = spawn(binary, [...args], {
    stdio: ["pipe", "ignore", "pipe"],
    windowsHide: true,
  });
  let log: string = "";
  let failure: Error | undefined;
  let closed: boolean = false;

  const done: Promise<string> = new Promise<string>(
    (
      resolve: (output: string) => void,
      reject: (error: Error) => void,
    ): void => {
      child.stderr!.setEncoding("utf8");
      child.stderr!.on("data", (chunk: string): void => {
        log += chunk;
      });
      // Ignore EPIPE / destroyed stdin writes when FFmpeg exits early; the
      // `close` handler surfaces FFmpeg's exit status and stderr tail.
      child.stdin!.on("error", (): void => undefined);
      child.on("error", (error: Error): void => {
        closed = true;
        failure = new Error(`FFmpeg ${binary} did not start`, { cause: error });
        reject(failure);
      });
      child.on("close", (code: number | null): void => {
        closed = true;
        if (failure !== undefined) return;
        if (code === 0) {
          resolve(log);
        } else {
          failure = new Error(
            `FFmpeg ${binary} exited with ${code}:\n${log.trimEnd().split(/\r?\n/u).slice(-TAIL).join("\n")}`,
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
    if (stdin.write(chunk)) return;
    await new Promise<undefined>(
      (
        resolve: (value: undefined) => void,
        reject: (error: Error) => void,
      ): void => {
        function cleanup(): void {
          stdin.off("drain", onDrain);
          child.off("close", onClose);
          child.off("error", onError);
        }
        function onDrain(): void {
          cleanup();
          resolve(undefined);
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
        stdin.once("drain", onDrain);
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

/** Lines of FFmpeg's error output kept for a failure message. */
const TAIL: number = 12;
