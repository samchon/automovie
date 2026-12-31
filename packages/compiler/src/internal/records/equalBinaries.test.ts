import assert from "node:assert/strict";
import { test } from "vitest";

import { createJobTrial } from "../job/createJobTrial";
import { equalBinaries } from "./equalBinaries";

type Numbers = Float64Array | Float32Array | Uint8Array | Int16Array;

/** The bytes of a list of numbers behind an offset in a larger buffer. */
function laid<View extends Numbers>(source: View, offset: number): View {
  const bytes: Uint8Array = new Uint8Array(offset + source.byteLength + 3).fill(offset + 1);
  bytes.set(new Uint8Array(source.buffer, source.byteOffset, source.byteLength), offset);
  return Reflect.construct(source.constructor, [bytes.buffer, offset, source.length]) as View;
}

test("two views are equal exactly where each pair of their elements is, wherever they lie", (): void => {
  const values: readonly number[] = [0, -0, 1, NaN, -1.5, 0, 255, Infinity, 3];
  for (const [make, offsets] of [
    [(list: readonly number[]): Numbers => Float64Array.from(list), [0, 8]],
    [(list: readonly number[]): Numbers => Float32Array.from(list), [0, 4]],
    [(list: readonly number[]): Numbers => Int16Array.from(list), [0, 2, 6]],
    [(list: readonly number[]): Numbers => Uint8Array.from(list), [0, 1, 2, 3, 5]],
  ] as const)
    for (let size: number = 0; size <= values.length; ++size) {
      const source: Numbers = make(values.slice(0, size));
      for (const a of offsets)
        for (const b of offsets) {
          assert.ok(equalBinaries(laid(source, a), laid(source, b)));
          for (let i: number = 0; i < size; ++i) {
            // Each place alone, so that the bytes before and behind the words are met too.
            const other: Numbers = source.slice();
            const signed: boolean = other instanceof Float64Array || other instanceof Float32Array;
            other[i] = signed && Object.is(source[i], 0) ? -0 : 7;
            const expected: boolean = source.every((one, at) => Object.is(one, other[at]));
            assert.equal(expected, false);
            assert.equal(equalBinaries(laid(source, a), laid(other, b)), expected);
          }
        }
    }
});

test("the same range needs no payload reads and a different NaN encoding needs a float comparison", () => {
  const trial = createJobTrial({ traversed: 16 });
  const a = new Uint32Array([0x7fc00001, 0]).buffer;
  const b = new Uint32Array([0xffc00001, 0]).buffer;
  assert.ok(equalBinaries(new Float32Array(a), new Float32Array(a), trial.debit));
  assert.equal(trial.usage().spent.traversed, 0);
  assert.ok(equalBinaries(new Float32Array(a, 0, 1), new Float32Array(b, 0, 1), trial.debit));
  assert.equal(trial.usage().spent.traversed, 16);
  assert.equal(trial.usage().exceeded, null);
  assert.ok(!equalBinaries(new Float32Array(a, 0, 1), new Float32Array(a, 4, 1), trial.debit));
  assert.equal(trial.usage().exceeded, "traversed");
});

test("any two NaN are one, and what lies behind them is still compared", (): void => {
  for (const [bits, set] of [
    [8, (view: DataView, at: number, sign: boolean): void => view.setBigUint64(at, sign ? 0xfff8000000000001n : 0x7ff8000000000000n, true)],
    [4, (view: DataView, at: number, sign: boolean): void => view.setUint32(at, sign ? 0xffc00001 : 0x7fc00000, true)],
  ] as const) {
    const make = (sign: boolean, last: number): Float64Array | Float32Array => {
      const buffer: ArrayBuffer = new ArrayBuffer(3 * bits);
      set(new DataView(buffer), bits, sign);
      const view: Float64Array | Float32Array = bits === 8 ? new Float64Array(buffer) : new Float32Array(buffer);
      view[2] = last;
      return view;
    };
    assert.ok(equalBinaries(make(false, 1), make(true, 1)));
    assert.ok(!equalBinaries(make(false, 1), make(true, 2)));
    // As bytes the two patterns differ.
    const [one, other] = [false, true].map((sign) => make(sign, 1).buffer as ArrayBuffer);
    assert.ok(!equalBinaries(one!, other!));
    assert.ok(!equalBinaries(new DataView(one!), new DataView(other!)));
  }
});

test("type and length count, and an empty buffer or one that was given away shows nothing", (): void => {
  assert.ok(!equalBinaries(Uint8Array.of(1), Int8Array.of(1)));
  assert.ok(!equalBinaries(Uint8Array.of(1), Uint8Array.of(1).buffer));
  assert.ok(!equalBinaries(Uint8Array.of(1), Uint8Array.of(1, 0)));
  const given: ArrayBuffer = new ArrayBuffer(8);
  const view: Float64Array = new Float64Array(given);
  const dataView: DataView = new DataView(given);
  structuredClone(given, { transfer: [given] });
  assert.ok(equalBinaries(view, new Float64Array(0)));
  assert.ok(equalBinaries(dataView, new DataView(new ArrayBuffer(0))));
  assert.ok(!equalBinaries(dataView, new DataView(new ArrayBuffer(1))));
  assert.ok(equalBinaries(given, new ArrayBuffer(0)));
  assert.ok(!equalBinaries(view, new Float64Array(1)));
  // Shadowed BYTES_PER_ELEMENT must never mask differing bytes on integer views.
  const a: Uint8Array = Uint8Array.of(1, 2, 3, 4);
  const b: Uint8Array = Uint8Array.of(1, 9, 3, 4);
  Object.defineProperty(a, "BYTES_PER_ELEMENT", { value: 0 });
  assert.ok(!equalBinaries(a, b));
});
