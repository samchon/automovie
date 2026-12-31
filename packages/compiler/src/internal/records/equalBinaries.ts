import type { IAutoMovieCompilerJobRequest } from "../../session";
import { readView } from "./inputs/readView";

const EMPTY: ArrayBuffer = new ArrayBuffer(0);

/**
 * Whether two buffers or views of one type show the same, compared four bytes at a time.
 *
 * Only where the bytes differ are the elements read, because floats count by their value: -0 differs
 * from 0, and any two `NaN` are the same, as in `Plain.encodePlainContent`.
 */
export function equalBinaries(
  before: ArrayBuffer | ArrayBufferView,
  after: ArrayBuffer | ArrayBufferView,
  debit?: IAutoMovieCompilerJobRequest.ITrial["debit"],
): boolean {
  if (before.constructor !== after.constructor) return false;
  const left: IRange = rangeOf(before);
  const right: IRange = rangeOf(after);
  if (left.brand !== right.brand) return false;
  const length: number = left.byteLength;
  if (length !== right.byteLength) return false;
  // A buffer that was given away shows nothing, and no view can be laid on it.
  if (length === 0) return true;
  if (left.buffer === right.buffer && left.byteOffset === right.byteOffset) return true;
  const stride: number = floatStride(left.brand);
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
      if (one[i] !== two[i] && (stride === 0 || !equalFloats(before, after, stride, head + 4 * i, 4, debit))) {
        charge(i + 1, 4);
        return false;
      }
    charge(words, 4);
  }
  return equalBytes(tail, length);

  function equalBytes(from: number, to: number): boolean {
    if (from === to) return true;
    const one: Uint8Array = new Uint8Array(left.buffer, left.byteOffset, length);
    const two: Uint8Array = new Uint8Array(right.buffer, right.byteOffset, length);
    for (let i: number = from; i < to; ++i)
      if (one[i] !== two[i] && (stride === 0 || !equalFloats(before, after, stride, i, 1, debit))) {
        charge(i - from + 1, 1);
        return false;
      }
    charge(to - from, 1);
    return true;
  }

  function charge(count: number, size: number): void {
    debit?.("operations", count);
    debit?.("traversed", 2 * size * count);
  }
}

/** Whether the floating-point elements covering differing bytes still match by value (e.g. distinct NaN payloads). */
function equalFloats(
  before: ArrayBuffer | ArrayBufferView,
  after: ArrayBuffer | ArrayBufferView,
  stride: number,
  from: number,
  size: number,
  debit: IAutoMovieCompilerJobRequest.ITrial["debit"] | undefined,
): boolean {
  const left = before as unknown as ArrayLike<number>;
  const right = after as unknown as ArrayLike<number>;
  const last: number = Math.floor((from + size - 1) / stride);
  for (let i: number = Math.floor(from / stride); i <= last; ++i) {
    debit?.("operations");
    debit?.("traversed", 2 * stride);
    if (!Object.is(left[i], right[i])) return false;
  }
  return true;
}

function floatStride(brand: string): number {
  switch (brand) {
    case "Float64Array":
      return 8;
    case "Float32Array":
      return 4;
    case "Float16Array":
      return 2;
    default:
      return 0;
  }
}

function rangeOf(value: ArrayBuffer | ArrayBufferView): IRange {
  if (!ArrayBuffer.isView(value))
    return { brand: "ArrayBuffer", buffer: value, byteOffset: 0, byteLength: value.byteLength };
  try {
    return readView(value);
  } catch {
    return { brand: "DataView", buffer: EMPTY, byteOffset: 0, byteLength: 0 };
  }
}

interface IRange {
  readonly brand: string;
  readonly buffer: ArrayBufferLike;
  readonly byteOffset: number;
  readonly byteLength: number;
}
