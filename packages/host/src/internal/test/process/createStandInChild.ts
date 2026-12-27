import { EventEmitter } from "node:events";
import { PassThrough, Writable } from "node:stream";

import type { IStandInChild } from "./IStandInChild";

/**
 * Stand in for a child process that a test plays. Like a real one it has a pipe
 * only where `stdio` asks for one, and `close` follows the end of its outputs.
 * It ends when the test says, also after a kill.
 *
 * @param stdio What the parent asked for the three standard streams.
 */
export function createStandInChild(stdio: readonly string[]): IStandInChild {
  const stdin: Writable | null = stdio[0] === "pipe"
    ? new Writable({
      highWaterMark: 1,
      write: (chunk: Buffer, _encoding: BufferEncoding, done: () => void): void => child.take(chunk, done),
    })
    : null;
  const stdout: PassThrough | null = stdio[1] === "pipe" ? new PassThrough() : null;
  const stderr: PassThrough = new PassThrough();
  let left: boolean = false;
  const child: IStandInChild = Object.assign(new EventEmitter(), {
    pid: 4321,
    stdin,
    stdout,
    stderr,
    exitCode: null as number | null,
    signalCode: null as string | null,
    input: [] as Buffer[],
    kills: [] as string[],
    take(chunk: Buffer, done: () => void): void {
      child.input.push(Buffer.from(chunk));
      setImmediate(done);
    },
    kill(signal: string = "SIGTERM"): boolean {
      child.kills.push(signal);
      child.emit("killed", signal);
      return true;
    },
    exit(code: number | null, signal: string | null = null): void {
      if (left) return;
      left = true;
      child.exitCode = code;
      child.signalCode = signal;
      stdin?.destroy();
      const outputs: PassThrough[] = stdout === null ? [stderr] : [stdout, stderr];
      let open: number = outputs.length;
      for (const output of outputs) {
        const closed = (): void => {
          if (--open === 0) setImmediate((): boolean => child.emit("close", code, signal));
        };
        if (output.closed) closed();
        else output.once("close", closed);
        output.end();
      }
    },
  });
  return child;
}
