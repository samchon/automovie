import type { IUnitStep } from "./IUnitStep";

/**
 * Find the latest step for a file in blocks from the end of the ledger to its start.
 * Ignore a pending append and join line fragments before decoding any UTF-8 text.
 */
export function lastStepIn(file: string, blocks: Iterable<Buffer>): IUnitStep | undefined {
  for (const step of lastStepIn.all(file, blocks)) return step;
  return undefined;
}

/** Read earlier steps only while following the same file through its interrupted attempts. */
lastStepIn.all = function* (file: string, blocks: Iterable<Buffer>): Generator<IUnitStep> {
  const rest: Buffer[] = [];
  let complete: boolean = false;
  function matches(first: Buffer): IUnitStep | undefined {
    if (!first.length && !rest.length) return undefined;
    const bytes = rest.length ? Buffer.concat([first, ...rest.reverse()]) : first;
    rest.length = 0;
    const step: IUnitStep = JSON.parse(bytes.toString("utf8"));
    // Restoring a result skips the callback and leaves the preceding hook clock running.
    return step.file === file && step.phase !== "restored" ? step : undefined;
  }
  for (const block of blocks) {
    let end: number = block.length;
    while (end > 0) {
      const newline = block.lastIndexOf(10, end - 1);
      if (newline < 0) break;
      if (complete) {
        const step = matches(block.subarray(newline + 1, end));
        if (step) yield step;
      }
      complete = true;
      end = newline;
    }
    if (complete && end > 0) rest.push(block.subarray(0, end));
  }
  if (complete) {
    const step = matches(Buffer.alloc(0));
    if (step) yield step;
  }
};
