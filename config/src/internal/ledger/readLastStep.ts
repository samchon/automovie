import * as fs from "node:fs";

import type { IUnitStep } from "./IUnitStep";
import { lastStepIn } from "./lastStepIn.ts";

/** Read backwards only as far as the watched file's last complete step, even while other files append. */
export function readLastStep(path: string, file: string): IUnitStep | undefined {
  return lastStepIn(file, readBlocks(path));
}

/** Newest first. Leaving the loop also closes the file after an early match. */
readLastStep.all = (path: string, file: string): Generator<IUnitStep> =>
  lastStepIn.all(file, readBlocks(path));

function* readBlocks(path: string): Generator<Buffer> {
  if (!fs.existsSync(path)) return;
  const fd: number = fs.openSync(path, "r");
  try {
    const { size, blksize } = fs.fstatSync(fd);
    yield* blocks(size, blksize || size);
  } finally {
    fs.closeSync(fd);
  }

  function* blocks(end: number, width: number): Generator<Buffer> {
    while (end > 0) {
      const length: number = Math.min(width, end);
      const block = Buffer.allocUnsafe(length);
      end -= length;
      let at: number = 0;
      while (at < length) {
        const read: number = fs.readSync(fd, block, at, length - at, end + at);
        if (!read) throw new Error("The open step ledger was shortened.");
        at += read;
      }
      yield block;
    }
  }
}
