import * as fs from "node:fs";

import type { IUnitStep } from "./IUnitStep";
import { lastStepIn } from "./lastStepIn.ts";

/** Read backwards only as far as the watched file's last complete step, even while other files append. */
export function readLastStep(
  path: string,
  file: string,
): IUnitStep | undefined {
  if (!fs.existsSync(path)) return undefined;
  const fd: number = fs.openSync(path, "r");
  try {
    const { size, blksize } = fs.fstatSync(fd);
    return lastStepIn(file, blocks(size, blksize || size));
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
