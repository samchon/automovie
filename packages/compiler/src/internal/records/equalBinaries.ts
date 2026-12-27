import { readView } from "./inputs/readView";

/**
 * Whether two buffers or views of one type show the same, compared four bytes at a time.
 *
 * Only where the bytes differ are the elements read, because floats count by their value: -0 differs
 * from 0, and any two `NaN` are the same, as in `Plain.encodePlainContent`.
 */
export function equalBinaries(
  before: ArrayBuffer | ArrayBufferView,
  after: ArrayBuffer | ArrayBufferView,
): boolean {
  if (before.constructor !== after.constructor) return false;
  const left: IRange = rangeOf(before);
  const right: IRange = rangeOf(after);
  const length: number = left.byteLength;
  if (length !== right.byteLength) return false;
  // A buffer that was given away shows nothing, and no view can be laid on it.
  if (length === 0) return true;
  const lead: number = -left.byteOffset & 3;
  // Words can be read only where both sides reach a multiple of four together.
  const head: number = lead === (-right.byteOffset & 3) ? Math.min(lead, length) : length;
  const words: number = (length - head) >>> 2;
  const tail: number = head + 4 * words;
  if (!equalBytes(0, head)) return false;
  if (words > 0) {
    const one: Uint32Array = new Uint32Array(left.buffer, left.byteOffset + head, words);
    const two: Uint32Array = new Uint32Array(right.buffer, right.byteOffset + head, words);
    for (let i: number = 0; i < words; ++i)
      if (one[i] !== two[i] && !equalElements(before, after, head + 4 * i, 4)) return false;
  }
  return equalBytes(tail, length);

  function equalBytes(from: number, to: number): boolean {
    if (from === to) return true;
    const one: Uint8Array = new Uint8Array(left.buffer, left.byteOffset, length);
    const two: Uint8Array = new Uint8Array(right.buffer, right.byteOffset, length);
    for (let i: number = from; i < to; ++i)
      if (one[i] !== two[i] && !equalElements(before, after, i, 1)) return false;
    return true;
  }
}

/** Whether the elements that hold some differing bytes have one value all the same. */
function equalElements(
  before: ArrayBuffer | ArrayBufferView,
  after: ArrayBuffer | ArrayBufferView,
  from: number,
  size: number,
): boolean {
  // Neither a buffer nor a `DataView` has elements.
  if (!("BYTES_PER_ELEMENT" in before)) return false;
  const left = before as unknown as IElements;
  const right = after as unknown as IElements;
  const last: number = Math.floor((from + size - 1) / left.BYTES_PER_ELEMENT);
  for (let i: number = Math.floor(from / left.BYTES_PER_ELEMENT); i <= last; ++i)
    if (!Object.is(left[i], right[i])) return false;
  return true;
}

function rangeOf(value: ArrayBuffer | ArrayBufferView): IRange {
  return ArrayBuffer.isView(value)
    ? readView(value)
    : { buffer: value, byteOffset: 0, byteLength: value.byteLength };
}

interface IRange {
  readonly buffer: ArrayBufferLike;
  readonly byteOffset: number;
  readonly byteLength: number;
}

interface IElements extends ArrayLike<unknown> {
  readonly BYTES_PER_ELEMENT: number;
}
