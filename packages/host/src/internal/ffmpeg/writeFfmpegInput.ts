import type { ChildProcess } from "node:child_process";
import type { Writable } from "node:stream";

/**
 * Write a source to a child's standard input and close it at the source's end.
 *
 * The next chunk is asked for only after the pipe has taken the previous one, so
 * its owner may use the bytes again. A child that ends early stops the reading;
 * its exit status tells why, so that is no failure here.
 *
 * @throws When the source itself fails.
 */
export async function writeFfmpegInput(
  child: ChildProcess,
  source: AsyncIterable<Uint8Array>,
): Promise<void> {
  const stdin: Writable = child.stdin!;
  // A child that exits early breaks its pipe; `close` reports its status.
  stdin.on("error", (): void => undefined);
  for await (const chunk of source)
    if (!(await writeChunk(child, stdin, chunk))) return;
  stdin.end();
}

/** Write one chunk; false when the child closed before it had taken it. */
function writeChunk(
  child: ChildProcess,
  stdin: Writable,
  chunk: Uint8Array,
): Promise<boolean> {
  return new Promise<boolean>((resolve: (taken: boolean) => void): void => {
    // Node 24 writable.js afterWrite can signal drain before invoking the
    // callback. A true return only permits another write.
    let drained: boolean = false;
    let written: boolean = false;
    function settle(taken: boolean): void {
      stdin.off("drain", onDrain);
      child.off("close", onClose);
      child.off("error", onClose);
      resolve(taken);
    }
    function onDrain(): void {
      drained = true;
      if (written) settle(true);
    }
    function onClose(): void {
      settle(false);
    }
    child.once("close", onClose);
    child.once("error", onClose);
    drained = stdin.write(chunk, (error?: Error | null): void => {
      if (error !== undefined && error !== null) {
        settle(false);
        return;
      }
      written = true;
      if (drained) settle(true);
    });
    if (!drained) stdin.once("drain", onDrain);
  });
}
