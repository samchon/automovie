import type { EventEmitter } from "node:events";
import type { PassThrough, Writable } from "node:stream";

/** A child process that a test plays. It emits `killed` when its parent kills it. */
export interface IStandInChild extends EventEmitter {
  readonly pid: number;
  readonly stdin: Writable | null;
  readonly stdout: PassThrough | null;
  readonly stderr: PassThrough;
  exitCode: number | null;
  signalCode: string | null;

  /** A copy of every chunk that its standard input took. */
  readonly input: Buffer[];

  /** Every signal that its parent sent. */
  readonly kills: string[];

  /** Take one chunk of the standard input. By default it is copied and done at once. */
  take: (chunk: Buffer, done: () => void) => void;

  kill(signal?: string): boolean;

  /** End the process, and close it once its outputs are read or destroyed. */
  exit(code: number | null, signal?: string | null): void;
}
