import type { IHumanSkinContactSampleResult } from "./IHumanSkinContactSampleResult";

const EMPTY_TRANSFERS: readonly ArrayBuffer[] = [];

/**
 * Return the underlying `ArrayBuffer` when `view` exclusively owns a non-empty,
 * full-buffer, fixed-length, non-detached `ArrayBuffer`; otherwise `null`.
 */
function extractTransferableBuffer(
  view: Int32Array | Float64Array,
): ArrayBuffer | null {
  if (view.byteLength === 0) return null;
  const buffer: ArrayBufferLike = view.buffer;
  if (!(buffer instanceof ArrayBuffer)) return null;
  if (view.byteOffset !== 0 || view.byteLength !== buffer.byteLength)
    return null;
  const descriptor: ArrayBuffer & {
    readonly detached?: boolean;
    readonly resizable?: boolean;
  } = buffer;
  if (descriptor.detached === true || descriptor.resizable === true)
    return null;
  return buffer;
}

/**
 * Collect exclusively owned, non-empty, unaliased, fixed-length `ArrayBuffer`s
 * from one wave's sample results for zero-copy `MessagePort` transfer.
 *
 * Uses zero-Map fast paths for 0..2 distinct buffers while matching exact
 * multiplicity-1 exclusion across all aliasing patterns.
 */
export function collectTransferableSampleBuffers(
  count: number,
  readResult: (index: number) => IHumanSkinContactSampleResult,
): readonly ArrayBuffer[] {
  if (count === 0) return EMPTY_TRANSFERS;
  let first: ArrayBuffer | null = null;
  let firstCount: number = 0;
  let second: ArrayBuffer | null = null;
  let secondCount: number = 0;
  let counts: Map<ArrayBuffer, number> | null = null;

  for (let i: number = 0; i < count; ++i) {
    const result: IHumanSkinContactSampleResult = readResult(i);
    for (let slot: number = 0; slot < 2; ++slot) {
      const buffer: ArrayBuffer | null = extractTransferableBuffer(
        slot === 0 ? result.vertices : result.shifts,
      );
      if (buffer === null) continue;
      if (counts !== null) {
        counts.set(buffer, (counts.get(buffer) ?? 0) + 1);
        continue;
      }
      if (first === null) {
        first = buffer;
        firstCount = 1;
        continue;
      }
      if (buffer === first) {
        firstCount += 1;
        continue;
      }
      if (second === null) {
        second = buffer;
        secondCount = 1;
        continue;
      }
      if (buffer === second) {
        secondCount += 1;
        continue;
      }
      counts = new Map<ArrayBuffer, number>();
      counts.set(first, firstCount);
      counts.set(second, secondCount);
      counts.set(buffer, 1);
    }
  }

  if (counts !== null) {
    const transfers: ArrayBuffer[] = [];
    for (const [buffer, seen] of counts)
      if (seen === 1) transfers.push(buffer);
    return transfers;
  }
  if (first === null) return EMPTY_TRANSFERS;
  if (second === null) return firstCount === 1 ? [first] : EMPTY_TRANSFERS;
  if (firstCount === 1 && secondCount === 1) return [first, second];
  if (firstCount === 1) return [first];
  if (secondCount === 1) return [second];
  return EMPTY_TRANSFERS;
}
